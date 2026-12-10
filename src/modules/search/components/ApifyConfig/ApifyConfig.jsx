import { useState } from "react";
import Card from "../../../../shared/components/Card/Card";
import Icon from "../../../../shared/components/Icon/Icon";
import { testApifyConnection } from "../../searchService";
import { useSearchStore } from "../../searchStore";
import "./ApifyConfig.scss";

export default function ApifyConfig() {
  const token = useSearchStore((s) => s.token);
  const rememberToken = useSearchStore((s) => s.rememberToken);
  const setToken = useSearchStore((s) => s.setToken);
  const setRememberToken = useSearchStore((s) => s.setRememberToken);
  const [show, setShow] = useState(false);
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState(null);

  function handleTokenChange(e) {
    setToken(e.target.value);
    if (status) setStatus(null);
  }

  async function handleTest() {
    setTesting(true);
    setStatus(null);
    try {
      const account = await testApifyConnection(token);
      const label = account.username ? `@${account.username}` : account.email;
      setStatus({
        ok: true,
        text: label ? `Connected as ${label}` : "Connected to Apify",
      });
    } catch (e) {
      setStatus({
        ok: false,
        text: e?.message || "Connection test failed.",
      });
    } finally {
      setTesting(false);
    }
  }

  return (
    <Card icon="lock" title="Apify configuration" subtitle={token.trim() ? "Token saved for job fetching" : "Paste your Apify API token"}>
      <div className="field">
        <label htmlFor="apify-token">Apify token</label>
        <span className="input-wrap">
          <input
            id="apify-token"
            type={show ? "text" : "password"}
            value={token}
            onChange={handleTokenChange}
            placeholder="apify_api_..."
            autoComplete="off"
          />
          <button
            type="button"
            className="icon-btn"
            aria-label={show ? "Hide token" : "Show token"}
            onClick={() => setShow(!show)}
          >
            <Icon name={show ? "eyeOff" : "eye"} />
          </button>
        </span>
      </div>

      <label className="check">
        <input type="checkbox" checked={rememberToken} onChange={(e) => setRememberToken(e.target.checked)} />
        <span>Remember on this browser</span>
      </label>
      {rememberToken && (
        <p className="note info"><Icon name="lock" />Stored unencrypted in this browser only. Use a device you trust.</p>
      )}

      <div className="apify-actions">
        <button
          type="button"
          className="btn soft apify-test-btn"
          onClick={handleTest}
          disabled={testing || !token.trim()}
        >
          <Icon name={testing ? "bolt" : "check"} />
          {testing ? "Testing..." : "Test connection"}
        </button>
      </div>

      {status && (
        <p className={`apify-status ${status.ok ? "ok" : "err"}`} role="status">
          <Icon name={status.ok ? "check" : "info"} />
          <span>{status.text}</span>
        </p>
      )}
    </Card>
  );
}
