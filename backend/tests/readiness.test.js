import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyPortalSchema } from '../src/readiness.js';

function fixture() {
  const probes = new Map();
  const db = { application: {findMany: async () => [{key:'crm',launchPath:'/crm/v2/login'}, {key:'lms',launchPath:'/lms/login'}]},
    auditSequence:{findUniqueOrThrow:async ({where})=>{assert.equal(where.id,1); return {id:1}}} };
  for (const model of ['user','session','loginWindow','grant','appVisit','organization','organizationMembership',
    'organizationApplication','organizationGrant','auditEvent','ssoClient','ssoSubject','ssoBinding','ssoCode','ssoToken','accountActionToken']) {
    db[model]={findFirst: async options => { probes.set(model,options); return null; }};
  }
  return {db, probes};
}

test('startup accepts empty operational tables without counting any rows', async () => {
  const {db,probes}=fixture();
  await verifyPortalSchema(db);
  assert.equal(probes.size,16);
  for(const name of ['session','loginWindow','grant','appVisit','organizationMembership','organizationApplication','organizationGrant','ssoCode','ssoToken']) {
    assert.equal(Object.values(probes.get(name).select).length,1);
  }
});

test('missing registry and schema errors still stop startup', async () => {
  const {db}=fixture();
  db.application.findMany=async()=>[{key:'crm'}];
  await assert.rejects(verifyPortalSchema(db),/Incomplete registry/);
  const broken=fixture().db;
  broken.session.findFirst=async()=>{throw Error('test missing table')};
  await assert.rejects(verifyPortalSchema(broken),/test missing table/);
});
