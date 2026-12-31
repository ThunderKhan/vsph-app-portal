"""Validate the manual env template with a separate disposable config only."""
if not __debug__:
    raise SystemExit("This verification requires Python assertions; run without -O or PYTHONOPTIMIZE.")

import pathlib
import secrets
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
original = (ROOT / ".env.example").read_text(encoding="utf-8").splitlines()
required = {
    "PORTAL_DB_ROOT_PASSWORD": secrets.token_hex(32),
    "PORTAL_DB_PASSWORD": secrets.token_hex(32),
    "PORTAL_SECRET_KEY": secrets.token_hex(48),
    "PORTAL_BOOTSTRAP_PASSWORD": secrets.token_urlsafe(32),
}
optional_secrets = {
    "PORTAL_RESEND_API_KEY", "PORTAL_SSO_CRM_SECRET", "PORTAL_SSO_LMS_SECRET",
    "PORTAL_EMAIL_FROM", "PORTAL_EMAIL_DOMAIN", "PORTAL_PUBLIC_ORIGIN", "PORTAL_SSO_ORIGIN",
}
seen = {}
for line in original:
    if line and not line.startswith("#"):
        key, sep, value = line.partition("=")
        assert sep and key not in seen
        seen[key] = value
assert all(seen.get(key) == "" for key in {*required, *optional_secrets})
assert seen["PORTAL_EMAIL_MODE"] == "disabled" and seen["PORTAL_BOOTSTRAP_EMAIL"] == "owner@example.test"
# Do not replace an existing root .env or print the expanded configuration.
with tempfile.TemporaryDirectory(prefix="vsph-manual-env-") as directory:
    filename = pathlib.Path(directory) / ".env"
    filename.write_text("\n".join(key + "=" + required.get(key, value) for key, value in seen.items()) + "\n", encoding="utf-8")
    filename.chmod(0o600)
    subprocess.run(["docker", "compose", "--env-file", str(filename), "config", "--quiet"], cwd=ROOT, check=True)
print("PASS manually filled .env.example Compose configuration, optional integrations disabled and no committed secrets")
