/* us-003 / t002 — Integracao de login: mutation GraphQL, sessao e analytics.
 * Consome a mutation de login do backend (us-001) via GraphQL.
 * Config por ambiente: window.__ENV__ (injetavel) ou defaults.
 */
(function (global) {
	"use strict";

	var ENV = global.__ENV__ || {};
	var API_URL = ENV.API_URL || "http://localhost:8000/";
	var TOKEN_KEY = "auth_token";

	/* ---- Analytics ---- */
	/* Eventos snake_case objeto_acao. NUNCA inclua senha/hash/e-mail em claro. */
	function track(event, properties) {
		var payload = Object.assign({ timestamp: new Date().toISOString() }, properties || {});
		var tracker = global.analyticsTrack;
		if (typeof tracker === "function") {
			tracker(event, payload);
		} else {
			console.log("[analytics]", event, JSON.stringify(payload));
		}
	}

	/* ---- Sessao ---- */
	function setToken(token) {
		try { global.localStorage.setItem(TOKEN_KEY, token); } catch (e) {}
	}
	function getToken() {
		try { return global.localStorage.getItem(TOKEN_KEY); } catch (e) { return null; }
	}
	function clearToken() {
		try { global.localStorage.removeItem(TOKEN_KEY); } catch (e) {}
	}
	/* Injeta o token nas requisicoes protegidas seguintes. */
	function authHeaders() {
		var t = getToken();
		return t ? { Authorization: "Bearer " + t } : {};
	}

	/* ---- Login ---- */
	/* Retorna Promise<{ ok, token?, motivo? }>. Nunca vaza detalhe sensivel. */
	function login(email, senha) {
		track("login_iniciado", { origem_tela: "login" });
		var query = "mutation Login($data: LoginInput!) { login(data: $data) { token } }";
		return fetch(API_URL, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ query: query, variables: { data: { email: email, password: senha } } })
		})
			.then(function (res) { return res.json(); })
			.then(function (json) {
				var token = json && json.data && json.data.login && json.data.login.token;
				if (token) {
					setToken(token);
					track("login_sucesso", { user_id: "authenticated" });
					return { ok: true, token: token };
				}
				track("login_falha", { motivo: "credenciais_invalidas" });
				return { ok: false, motivo: "credenciais_invalidas" };
			})
			.catch(function () {
				track("login_falha", { motivo: "erro_servidor" });
				return { ok: false, motivo: "erro_servidor" };
			});
	}

	global.Auth = {
		login: login,
		getToken: getToken,
		clearToken: clearToken,
		authHeaders: authHeaders,
		track: track
	};
})(window);
