/* us-003 / t001 — Tela de login: formulario, validacao e estados de UI.
 * Consome a camada de integracao Auth (auth.js / t002).
 */
(function () {
	"use strict";

	var form = document.getElementById("login-form");
	if (!form) return;

	var emailEl = document.getElementById("email");
	var senhaEl = document.getElementById("senha");
	var emailErr = document.getElementById("email-error");
	var senhaErr = document.getElementById("senha-error");
	var formErr = document.getElementById("form-error");
	var formOk = document.getElementById("form-success");
	var btn = document.getElementById("submit-btn");

	var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
	var GENERIC_ERROR = "E-mail ou senha invalidos.";

	function clearErrors() {
		emailErr.textContent = "";
		senhaErr.textContent = "";
		formErr.hidden = true;
		formErr.textContent = "";
		formOk.hidden = true;
	}

	/* Validacao ANTES do envio (CA). Retorna true se valido. */
	function validate(email, senha) {
		var valid = true;
		if (!email) { emailErr.textContent = "Informe o e-mail."; valid = false; }
		else if (!EMAIL_RE.test(email)) { emailErr.textContent = "E-mail em formato invalido."; valid = false; }
		if (!senha) { senhaErr.textContent = "Informe a senha."; valid = false; }
		return valid;
	}

	function setLoading(loading) {
		btn.disabled = loading;
		btn.textContent = loading ? "Entrando..." : "Entrar";
	}

	form.addEventListener("submit", function (ev) {
		ev.preventDefault();
		clearErrors();

		var email = (emailEl.value || "").trim();
		var senha = senhaEl.value || "";

		/* Bloqueia o submit e NAO aciona o login se a entrada e invalida. */
		if (!validate(email, senha)) {
			return;
		}

		setLoading(true);
		window.Auth.login(email, senha).then(function (result) {
			setLoading(false);
			if (result.ok) {
				formOk.hidden = false;
				/* Redirecionamento pos-login (area protegida). */
				var dest = (window.__ENV__ && window.__ENV__.POST_LOGIN_URL) || "/index.html";
				window.setTimeout(function () { window.location.assign(dest); }, 400);
			} else {
				/* Mensagem generica: nao distingue e-mail inexistente de senha incorreta. */
				formErr.textContent = GENERIC_ERROR;
				formErr.hidden = false;
			}
		});
	});
})();
