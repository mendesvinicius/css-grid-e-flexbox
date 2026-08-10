/*
 * Teste de conectividade Front-Back (ping/pong) — us-002 / t001-fe.
 *
 * Consome o contrato fixado na us-001 (backend api-student):
 *   GET /ping  ->  HTTP 200  { "message": "pong", "timestamp": "<ISO 8601>" }
 *   Rota publica (sem autenticacao no MVP).
 *
 * Entrega uma jornada FE coesa: botao de teste + maquina de estados
 * (ocioso -> carregando/desabilitado -> estado final -> apto a nova tentativa)
 * + componente de exibicao do statusCode com rotulo "Sucesso" (2xx) / "Erro"
 * (demais casos, rede e timeout), sem travar a UI.
 *
 * Instrumenta os eventos de analytics com nomes/propriedades EXATOS:
 *   - ping_test_iniciado { origem, timestamp }
 *   - ping_test_sucesso  { status_code, latencia_ms, timestamp }
 *   - ping_test_erro     { status_code?, tipo_erro, latencia_ms, timestamp }
 */
(function () {
  "use strict";

  // Endpoint configuravel (permite dev/homologacao). Padrao: backend local us-001.
  var API_BASE_URL =
    (window.PING_API_BASE_URL && String(window.PING_API_BASE_URL)) ||
    "http://localhost:8000";
  var PING_PATH = "/ping";
  var TIMEOUT_MS = 5000; // valor de timeout do cliente HTTP (lacuna do plano fixada aqui)

  // origem: dev|homolog — inferida do host (localhost => dev).
  function inferirOrigem() {
    var host = (window.location && window.location.hostname) || "";
    return host === "localhost" || host === "127.0.0.1" || host === "" ? "dev" : "homolog";
  }

  // Camada de analytics: usa window.analytics.track se existir; senao, loga no console
  // (instrumentacao "deixada preparada" conforme decisao de MVP, respeitando os nomes exatos).
  function track(evento, props) {
    try {
      if (window.analytics && typeof window.analytics.track === "function") {
        window.analytics.track(evento, props);
      } else {
        // Fallback observavel para o MVP.
        // eslint-disable-next-line no-console
        console.log("[analytics]", evento, props);
      }
    } catch (e) {
      // analytics nunca deve quebrar a UI
    }
  }

  function render(container, statusEl) {
    container.innerHTML = "";

    var titulo = document.createElement("h1");
    titulo.textContent = "Teste de Conectividade Front-Back";
    container.appendChild(titulo);

    var botao = document.createElement("button");
    botao.id = "ping-test-button";
    botao.type = "button";
    botao.className = "ping-btn";
    botao.textContent = "Testar conexão";
    container.appendChild(botao);

    var resultado = document.createElement("div");
    resultado.id = "ping-status";
    resultado.className = "ping-status ping-status--idle";
    resultado.setAttribute("role", "status");
    resultado.setAttribute("aria-live", "polite");
    resultado.textContent = "Aguardando teste…";
    container.appendChild(resultado);

    return { botao: botao, resultado: resultado };
  }

  function setIdle(resultado) {
    resultado.className = "ping-status ping-status--idle";
    resultado.textContent = "Aguardando teste…";
  }

  function setLoading(resultado) {
    resultado.className = "ping-status ping-status--loading";
    resultado.textContent = "Testando…";
  }

  function setSucesso(resultado, statusCode) {
    resultado.className = "ping-status ping-status--success";
    resultado.textContent = "Sucesso — statusCode " + statusCode;
  }

  function setErro(resultado, statusCode, tipoErro) {
    resultado.className = "ping-status ping-status--error";
    var detalhe = statusCode != null ? "statusCode " + statusCode : "tipo: " + tipoErro;
    resultado.textContent = "Erro — " + detalhe;
  }

  function executarPing(botao, resultado) {
    if (botao.disabled) return; // impede cliques duplicados / disparos concorrentes

    botao.disabled = true;
    setLoading(resultado);

    var origem = inferirOrigem();
    var inicio = Date.now();
    track("ping_test_iniciado", { origem: origem, timestamp: new Date().toISOString() });

    var controller = new AbortController();
    var timedOut = false;
    var timer = setTimeout(function () {
      timedOut = true;
      controller.abort();
    }, TIMEOUT_MS);

    fetch(API_BASE_URL + PING_PATH, {
      method: "GET",
      signal: controller.signal,
    })
      .then(function (res) {
        clearTimeout(timer);
        var latencia = Date.now() - inicio;
        var status = res.status;
        if (status >= 200 && status < 300) {
          setSucesso(resultado, status);
          track("ping_test_sucesso", {
            status_code: status,
            latencia_ms: latencia,
            timestamp: new Date().toISOString(),
          });
        } else {
          setErro(resultado, status, "http");
          track("ping_test_erro", {
            status_code: status,
            tipo_erro: "http",
            latencia_ms: latencia,
            timestamp: new Date().toISOString(),
          });
        }
      })
      .catch(function () {
        clearTimeout(timer);
        var latencia = Date.now() - inicio;
        var tipoErro = timedOut ? "timeout" : "rede";
        setErro(resultado, null, tipoErro);
        track("ping_test_erro", {
          tipo_erro: tipoErro,
          latencia_ms: latencia,
          timestamp: new Date().toISOString(),
        });
      })
      .then(function () {
        // sempre reabilita: a UI nunca trava e permite nova tentativa
        botao.disabled = false;
      });
  }

  function init() {
    var container = document.getElementById("ping-test-container");
    if (!container) {
      container = document.createElement("section");
      container.id = "ping-test-container";
      container.className = "ping-test-container";
      // Insere no topo do body sem quebrar o layout de estudo existente.
      document.body.insertBefore(container, document.body.firstChild);
    }
    var els = render(container);
    setIdle(els.resultado);
    els.botao.addEventListener("click", function () {
      executarPing(els.botao, els.resultado);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Exporta para permitir teste unitario / uso programatico.
  window.PingTest = { executarPing: executarPing, inferirOrigem: inferirOrigem };
})();