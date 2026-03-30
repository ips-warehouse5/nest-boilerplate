import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';
import Stripe from 'stripe';
import { Plan } from '../entities/plan.entity';
import { PlanPrice } from '../entities/plan-price.entity';
import { PlanType } from '@app-types/enums/plan-type.enum';
import { BillingInterval } from '@app-types/enums/billing-interval.enum';

type PriceSeed = {
  /** Amount in major currency unit (e.g. 9 = $9.00). Sent to Stripe as unit_amount * 100. */
  amount: number;
  currency: string;
  interval: BillingInterval;
};

type PlanSeed = {
  name: string;
  description: string;
  type: PlanType;
  prices: PriceSeed[];
};

const PLANS: PlanSeed[] = [
  {
    name: 'Starter',
    description: 'Perfect for individuals and small projects.',
    type: PlanType.SUBSCRIPTION,
    prices: [
      { amount: 9, currency: 'usd', interval: BillingInterval.MONTH },
      { amount: 90, currency: 'usd', interval: BillingInterval.YEAR },
    ],
  },
  {
    name: 'Pro',
    description: 'For growing teams that need more power and collaboration.',
    type: PlanType.SUBSCRIPTION,
    prices: [
      { amount: 29, currency: 'usd', interval: BillingInterval.MONTH },
      { amount: 290, currency: 'usd', interval: BillingInterval.YEAR },
    ],
  },
  {
    name: 'Enterprise',
    description:
      'Advanced features, priority support, and unlimited scale for large organizations.',
    type: PlanType.SUBSCRIPTION,
    prices: [
      { amount: 99, currency: 'usd', interval: BillingInterval.MONTH },
      { amount: 990, currency: 'usd', interval: BillingInterval.YEAR },
    ],
  },
  {
    name: 'Lifetime Access',
    description: 'One-time purchase for permanent access to all Pro features.',
    type: PlanType.ONE_TIME,
    prices: [
      { amount: 299, currency: 'usd', interval: BillingInterval.ONE_TIME },
    ],
  },
];

export default class PlanSeeder implements Seeder {
  track = false;

  public async run(
    dataSource: DataSource,
    _factoryManager: SeederFactoryManager,
  ): Promise<void> {
    void _factoryManager;

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeSecretKey) {
      throw new Error('STRIPE_SECRET_KEY is not set in environment variables');
    }

    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: '2026-02-25.clover',
    });

    const planRepository = dataSource.getRepository(Plan);
    const priceRepository = dataSource.getRepository(PlanPrice);

    for (const planData of PLANS) {
      // ── Stripe: find or create product by name ──────────────────────────
      const searchResult = await stripe.products.search({
        query: `name:'${planData.name}'`,
      });

      let stripeProduct: Stripe.Product;
      if (searchResult.data.length > 0) {
        stripeProduct = searchResult.data[0];
        console.log(
          `✓ Stripe product already exists: ${planData.name} (${stripeProduct.id})`,
        );
      } else {
        stripeProduct = await stripe.products.create({
          name: planData.name,
          description: planData.description,
        });
        console.log(
          `✓ Created Stripe product: ${planData.name} (${stripeProduct.id})`,
        );
      }

      // ── DB: find or create plan record ──────────────────────────────────
      let plan = await planRepository.findOne({
        where: { stripeProductId: stripeProduct.id },
      });

      if (!plan) {
        plan = await planRepository.save(
          planRepository.create({
            name: planData.name,
            description: planData.description,
            type: planData.type,
            stripeProductId: stripeProduct.id,
            isActive: true,
          }),
        );
        console.log(`  ✓ Saved plan to DB: ${planData.name}`);
      } else {
        console.log(`  ✓ Plan already in DB: ${planData.name}`);
      }

      // ── Prices ───────────────────────────────────────────────────────────
      const existingStripePrices = await stripe.prices.list({
        product: stripeProduct.id,
        active: true,
      });

      for (const priceData of planData.prices) {
        const unitAmount = priceData.amount * 100;

        // Find a matching price in Stripe by amount, currency, and interval
        const matchingStripePrice = existingStripePrices.data.find((p) => {
          const intervalMatch =
            priceData.interval === BillingInterval.ONE_TIME
              ? p.type === 'one_time'
              : p.recurring?.interval === priceData.interval;
          return (
            p.unit_amount === unitAmount &&
            p.currency === priceData.currency &&
            intervalMatch
          );
        });

        let stripePriceId: string;

        if (matchingStripePrice) {
          stripePriceId = matchingStripePrice.id;
          console.log(
            `  ↳ Stripe price already exists: ${priceData.currency.toUpperCase()} ${priceData.amount} / ${priceData.interval} (${stripePriceId})`,
          );
        } else {
          const created = await stripe.prices.create({
            unit_amount: unitAmount,
            currency: priceData.currency,
            product: stripeProduct.id,
            recurring:
              priceData.interval !== BillingInterval.ONE_TIME
                ? {
                    interval:
                      priceData.interval as Stripe.PriceCreateParams.Recurring.Interval,
                  }
                : undefined,
          });
          stripePriceId = created.id;
          console.log(
            `  ↳ Created Stripe price: ${priceData.currency.toUpperCase()} ${priceData.amount} / ${priceData.interval} (${stripePriceId})`,
          );
        }

        // DB: upsert price record
        const existingDbPrice = await priceRepository.findOne({
          where: { stripePriceId },
        });

        if (!existingDbPrice) {
          await priceRepository.save(
            priceRepository.create({
              plan,
              amount: priceData.amount,
              currency: priceData.currency,
              interval: priceData.interval,
              stripePriceId,
              isActive: true,
            }),
          );
        }
      }
    }
  }
}
