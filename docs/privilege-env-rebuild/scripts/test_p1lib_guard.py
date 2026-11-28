"""Tests for the application-PUT guard in p1lib.api(). Standard library only.

Run by hand (CI does not collect Python tests), from docs/privilege-env-rebuild/scripts:
  python3 -I test_p1lib_guard.py
or  python3 -I -m unittest discover -s . -p 'test_p1lib_guard.py'
"""
import io, json, os, sys, unittest, urllib.error
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import p1lib  # noqa: E402

ENV = "11111111-2222-3333-4444-555555555555"
APP = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
PATH = f"/environments/{ENV}/applications/{APP}"

CURRENT = {
    "id": APP, "environment": {"id": ENV}, "_links": {}, "createdAt": "x", "updatedAt": "y",
    "name": "PingOne Privilege", "enabled": True, "type": "WEB_APP", "protocol": "OPENID_CONNECT",
    "grantTypes": ["AUTHORIZATION_CODE"], "responseTypes": ["CODE"],
    "redirectUris": ["https://a/callback"], "description": "",
    "accessControl": {"group": {"type": "ANY_GROUP", "groups": [{"id": "g1"}]}},
}


def whole_body(**changes):
    body = {k: v for k, v in CURRENT.items() if k not in p1lib._APP_READONLY}
    body.update(changes)
    return body


class FakeResp:
    def __init__(self, status, payload):
        self.status, self._raw = status, json.dumps(payload).encode()

    def read(self):
        return self._raw


class Fake:
    """Stands in for urllib.request.urlopen: serves CURRENT on GET, records every request."""

    def __init__(self, get_status=200):
        self.get_status, self.calls = get_status, []

    def __call__(self, req):
        self.calls.append((req.get_method(), req.full_url, req.data))
        if req.get_method() == "GET":
            if self.get_status != 200:
                raise urllib.error.HTTPError(req.full_url, self.get_status, "err", {}, io.BytesIO(b'{"code":"X"}'))
            return FakeResp(200, CURRENT)
        return FakeResp(200, {"ok": True})

    def puts(self):
        return [c for c in self.calls if c[0] == "PUT"]


class GuardTests(unittest.TestCase):
    def setUp(self):
        patcher = mock.patch.dict(os.environ, {}, clear=False)
        patcher.start()
        self.addCleanup(patcher.stop)
        os.environ.pop("P1_ALLOW_APP_FIELD_DROP", None)

    def run_api(self, fake, *a, **kw):
        with mock.patch("urllib.request.urlopen", fake):
            return p1lib.api("tok", *a, **kw)

    def test_whole_object_put_with_one_change_is_sent(self):
        fake = Fake()
        body = whole_body(redirectUris=["https://a/callback", "https://b/callback"])
        code, _ = self.run_api(fake, PATH, "PUT", body)
        self.assertEqual(code, 200)
        self.assertEqual(len(fake.puts()), 1)
        self.assertEqual(json.loads(fake.puts()[0][2])["redirectUris"][1], "https://b/callback")

    def test_put_missing_access_control_is_refused_and_not_sent(self):
        fake = Fake()
        body = whole_body()
        del body["accessControl"]
        with self.assertRaises(p1lib.AppFieldDropRefused) as cm:
            self.run_api(fake, PATH, "PUT", body)
        msg = str(cm.exception)
        self.assertIn("accessControl", msg)
        self.assertIn("whole object", msg)
        self.assertIn("build the body from the GET result", msg)
        self.assertIn("P1_ALLOW_APP_FIELD_DROP=1", msg)
        self.assertEqual(fake.puts(), [])

    def test_put_with_emptied_field_is_refused(self):
        fake = Fake()
        with self.assertRaises(p1lib.AppFieldDropRefused) as cm:
            self.run_api(fake, PATH, "PUT", whole_body(grantTypes=[]))
        self.assertIn("grantTypes", str(cm.exception))
        self.assertEqual(fake.puts(), [])

    def test_access_control_changed_to_another_group_passes(self):
        fake = Fake()
        body = whole_body(accessControl={"group": {"type": "ANY_GROUP", "groups": [{"id": "g2"}]}})
        code, _ = self.run_api(fake, PATH, "PUT", body)
        self.assertEqual(code, 200)
        self.assertEqual(len(fake.puts()), 1)

    def test_full_url_and_query_string_are_still_guarded(self):
        fake = Fake()
        body = whole_body()
        del body["responseTypes"]
        with self.assertRaises(p1lib.AppFieldDropRefused):
            self.run_api(fake, f"https://api.pingone.com/v1{PATH}?x=1", "PUT", body)
        self.assertEqual(fake.puts(), [])

    def test_sub_resource_put_is_not_guarded(self):
        fake = Fake()
        code, _ = self.run_api(fake, PATH + "/secret", "PUT", {"secret": "x"})
        self.assertEqual(code, 200)
        self.assertEqual([c[0] for c in fake.calls], ["PUT"])  # no GET issued

    def test_non_put_calls_untouched(self):
        fake = Fake()
        self.run_api(fake, PATH)
        self.run_api(fake, PATH, "POST", {"name": "n"})
        self.assertEqual([c[0] for c in fake.calls], ["GET", "POST"])

    def test_get_failure_fails_closed(self):
        fake = Fake(get_status=500)
        with self.assertRaises(p1lib.AppFieldDropRefused) as cm:
            self.run_api(fake, PATH, "PUT", whole_body())
        self.assertIn("could not be made", str(cm.exception))
        self.assertEqual(fake.puts(), [])

    def test_override_env_var_lets_it_through(self):
        fake = Fake()
        body = whole_body()
        del body["accessControl"]
        os.environ["P1_ALLOW_APP_FIELD_DROP"] = "1"
        with mock.patch("sys.stderr", new=io.StringIO()) as err:
            code, _ = self.run_api(fake, PATH, "PUT", body)
        self.assertEqual(code, 200)
        self.assertEqual(len(fake.puts()), 1)
        self.assertIn("P1_ALLOW_APP_FIELD_DROP=1", err.getvalue())

    def test_override_also_skips_when_get_would_fail(self):
        fake = Fake(get_status=500)
        os.environ["P1_ALLOW_APP_FIELD_DROP"] = "1"
        with mock.patch("sys.stderr", new=io.StringIO()):
            code, _ = self.run_api(fake, PATH, "PUT", whole_body())
        self.assertEqual(code, 200)


    # --- nested loss (reviewer finding): keeping accessControl but removing what is inside it is the same harm

    def _refused(self, body, expect):
        fake = Fake()
        with self.assertRaises(p1lib.AppFieldDropRefused) as cm:
            self.run_api(fake, PATH, "PUT", body)
        self.assertIn(expect, str(cm.exception))
        self.assertEqual(fake.puts(), [])

    def test_access_control_kept_but_group_removed_is_refused(self):
        self._refused(whole_body(accessControl={"role": {"x": 1}}), "accessControl.group")

    def test_access_control_group_emptied_is_refused(self):
        self._refused(whole_body(accessControl={"group": {}}), "accessControl.group")

    def test_access_control_group_list_emptied_is_refused(self):
        self._refused(whole_body(accessControl={"group": {"type": "ANY_GROUP", "groups": []}}), "accessControl.group.groups")

    def test_lowercase_method_is_still_guarded(self):
        fake = Fake()
        body = whole_body()
        del body["accessControl"]
        with self.assertRaises(p1lib.AppFieldDropRefused):
            self.run_api(fake, PATH, "put", body)
        self.assertEqual(fake.puts(), [])

    # --- deliberate limit: changing or shrinking a non-empty list is a change, not a wipe, and is allowed

    def test_replacing_or_shrinking_a_list_is_allowed(self):
        current_multi = dict(CURRENT, grantTypes=["AUTHORIZATION_CODE", "REFRESH_TOKEN"])
        shrunk = dict(whole_body(), grantTypes=["AUTHORIZATION_CODE"])
        for body, cur in ((whole_body(grantTypes=["IMPLICIT"]), CURRENT), (shrunk, current_multi)):
            with mock.patch.object(sys.modules[__name__], "CURRENT", cur):
                fake = Fake()
                code, _ = self.run_api(fake, PATH, "PUT", body)
                self.assertEqual(code, 200)
                self.assertEqual(len(fake.puts()), 1)


if __name__ == "__main__":
    unittest.main()
