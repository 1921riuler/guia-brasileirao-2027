# Guia do Brasileirão 2027

Tabela das 38 rodadas, os 20 clubes, a pausa da Copa Feminina, clássicos, agenda de cada clube e o que a base de dados já mostra sobre o campeonato.

Página: https://1921riuler.github.io/guia-brasileirao-2027/

- **Tabela:** tabela básica da CBF, divulgada em 19/12/2026 (só janela de datas por rodada).
- **Projeção:** `projecao.json` (probabilidades por jogo e por clube, posições finais, backtest). Modelo LightGBM de gols + valor de mercado + Elo + forma + mando, simulação Monte Carlo de 20 mil temporadas; efeito de semana de copa como ajuste explícito.
- **Insights:** `insights.json` + `insights.js` (dez painéis). Scripts em `Riuler\fut_data\guia_2027\projecao`: `ins_sim.py` (decisão do campeonato, pontos que bastam, calendário, zebras, risco de técnico), `ins_decisivos.py` (jogos decisivos), `ins_reforco.py`, `ins_dados.py` (perfil, promovidos, viagem), `ins_promo_modelo.py`, `ins_tecnico.py`; `exportar_insights.py` junta tudo no `insights.json`.
- **Acompanhamento:** `acompanhamento.json`, gerado por `acompanhar.py` depois de cada rodada (atualizar `dados/calendario.csv` antes). Sem jogos, a tela mostra só a explicação. `acompanhar.py --teste N` simula N rodadas para testar a tela (grava fora do site).
- **Código da projeção** (`Riuler\fut_data\guia_2027\projecao`): `dataset.py` → `modelos.py estatico` e `modelos.py dinamico` → `validar_temporada.py` → `projecao_2027.py` → `exportar.py` (grava o `projecao.json`). Refazer depois da janela de janeiro.
- **Código:** `gerar_tabela.py` lê o PDF e grava o JSON (em `Riuler\fut_data\guia_2027`).

Para atualizar (dia, horário, estádio, nova versão do PDF): refaça o `tabela_2027.json`, copie as rodadas para o `dados.json` e faça o commit.

**Escudos:** pasta `escudos/` (webp 96 px). 18 vieram de `monte-seu-time` e `guia-conmebol`; Novorizontino e Vila Nova, da Wikimedia Commons (páginas do clube na Wikipédia). Escudo novo: arquivo `.webp` em `escudos/` e entrada no mapa `SLUG` do `index.html`.

## Ficha do jogo, agenda com as copas e "meu time"

- `extras.json` (gerado por `ins_extras.py`): histórico de confronto direto entre os 20 clubes (Série A, Copa do Brasil, Libertadores e Sul-Americana, 2015-2026) e a agenda de copas de cada clube, com as premissas de `copas2027.py`.
- `extras.js`: ficha do jogo (clique em qualquer jogo), agenda completa por clube com exportação `.ics` e o cartão "Seu time" (clube guardado no navegador, em `localStorage`).

## Comparador, glossário e cartão

- Comparador de dois clubes (`extras.js`): elenco, projeção, últimas temporadas, histórico do confronto e jogos de 2027.
- Glossário e perguntas frequentes em `index.html`.
- Cartão de compartilhamento do clube em foco: gerado no navegador (canvas), sem enviar nada a servidores. `og.png` é a imagem de prévia do link.
