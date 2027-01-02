import { buildStamp } from './build-stamp.mjs';

describe('buildStamp', () => {
  it.each([
    ['#123 (abc1234)', '123 (abc1234)'],
    ['123 (abc1234)', '123 (abc1234)'],
    [undefined, ''],
  ])('shows the version %s as "%s"', (given, shown) => {
    expect(buildStamp(given).buildVersion).toBe(shown);
  });

  it('gives the day it was built as YYYY-MM-DD', () => {
    expect(buildStamp('1', new Date('2027-01-02T03:04:05Z')).builtOn).toBe('2027-01-02');
    expect(buildStamp('1').builtOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
