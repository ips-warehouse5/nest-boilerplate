import { swaggerConfig } from './swagger.config';

describe('swaggerConfig', () => {
  it('includes API metadata and bearer auth', () => {
    expect(swaggerConfig.info.title).toBe('Nest Structure API');
    expect(swaggerConfig.info.description).toBe('API documentation');
    expect(swaggerConfig.info.version).toBe('1.0');
    expect(swaggerConfig.components?.securitySchemes).toHaveProperty('bearer');
  });
});
