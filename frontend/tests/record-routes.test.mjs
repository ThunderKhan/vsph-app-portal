import assert from 'node:assert/strict'
import test from 'node:test'
import {
  adminOrganizationId, adminOrganizationRoute, adminUserId, adminUserRoute, portalRoute,
} from '../src/portal-routes.ts'

for (const [record, parse, format, prefix] of [
  ['user', adminUserId, adminUserRoute, '/admin/users/'],
  ['organization', adminOrganizationId, adminOrganizationRoute, '/admin/organizations/'],
]) {
  test(record + ' record IDs round-trip without numeric aliasing', () => {
    // Boundaries of every binary magnitude in the safe-integer domain.
    const ids = new Set([1, Number.MAX_SAFE_INTEGER])
    for (let bit = 0; bit < 53; bit++) {
      for (const offset of [-1, 0, 1]) {
        const value = 2 ** bit + offset
        if (value > 0) ids.add(value)
      }
    }
    for (const id of ids) {
      const route = format(id)
      assert.equal(parse(route), id)
      assert.equal(portalRoute(route + '/'), route)
      assert.equal(parse(prefix + '0' + id), null)
    }
    for (let offset = 1n; offset <= 64n; offset++) {
      const tooLarge = BigInt(Number.MAX_SAFE_INTEGER) + offset
      assert.equal(parse(prefix + tooLarge), null)
      assert.equal(portalRoute(prefix + tooLarge), null)
    }
    for (const invalid of [0, -1, NaN, Infinity, 1.5, 2 ** 53]) {
      assert.throws(() => format(invalid))
    }
  })
}
