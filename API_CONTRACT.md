# Mudanças pendentes no PrismaAPI

Este documento lista **só o que o PrismaAPI ainda precisa implementar** para acompanhar o frontend.
Quando a última pendência for implementada, o arquivo sai do repositório.

Conferido contra o código do PrismaAPI (`D:\Projetos\PrismaAPI`, `main` em `5a37504`, em 1 de Dezembro
de 2026): `PreferenciasAvisosService.validar`, `PreferenciasAvisosDTO`, `AvisoDocs` e
`V1.8__CreateAvisos.sql`. As convenções gerais (nomes em português, `ErrorResponseDTO`, cache do Redis)
continuam valendo e não são repetidas.

As opções estão em [`src/constants/aviso/aviso.ts`](src/constants/aviso/aviso.ts)
(`opcoesLembreteInvestimentoAviso` e `opcoesLembreteMetaAviso`) e a gravação, em
[`src/services/aviso/aviso.service.ts`](src/services/aviso/aviso.service.ts) (`PUT /avisos/preferencias`).

---

## 1. Opções próprias para os lembretes de metas e de investimentos

**Hoje:** `diasLembreteInvestimento` e `diasLembreteMeta` aceitam os mesmos valores, 15, 30, 60 ou 90.
O `PreferenciasAvisosService.validar` usa um `LEMBRETES = Set.of(15, 30, 60, 90)` para os dois e
responde `400` com "Escolha um lembrete de 15, 30, 60 ou 90 dias!"; a tabela `preferencias_avisos`
repete a regra nos `CHECK` `preferencias_avisos_dias_lembrete_investimento_check` e
`preferencias_avisos_dias_lembrete_meta_check`.

**Precisa:** cada lembrete com o próprio conjunto. Metas ganham a semana e perdem os prazos longos
(lembrar de olhar o preço a cada dois ou três meses não ajuda a comprar na baixa); investimentos vão até
dois meses.

| Campo | Hoje | Precisa |
| --- | --- | --- |
| `diasLembreteInvestimento` | 15, 30, 60, 90 | 15, 30, 60 |
| `diasLembreteMeta` | 15, 30, 60, 90 | **7**, 15, 30 |

- **Validação separada por campo** no `PreferenciasAvisosService.validar`, cada uma com a própria
  mensagem: "Escolha um lembrete de investimentos de 15, 30 ou 60 dias!" e "Escolha um lembrete de
  metas de 7, 15 ou 30 dias!".
- **Migração `V3.0`** (o número seguinte ao último arquivo de `db/migration` e `db/test`, hoje a
  `V2.9`). Primeiro leva ao maior prazo que continua valendo quem escolheu um que saiu, depois troca os
  dois `CHECK`:

  ```sql
  UPDATE preferencias_avisos SET dias_lembrete_investimento = 60 WHERE dias_lembrete_investimento > 60;
  UPDATE preferencias_avisos SET dias_lembrete_meta = 30 WHERE dias_lembrete_meta > 30;

  ALTER TABLE preferencias_avisos DROP CONSTRAINT preferencias_avisos_dias_lembrete_investimento_check;
  ALTER TABLE preferencias_avisos
      ADD CONSTRAINT preferencias_avisos_dias_lembrete_investimento_check CHECK (dias_lembrete_investimento IN (15, 30, 60));

  ALTER TABLE preferencias_avisos DROP CONSTRAINT preferencias_avisos_dias_lembrete_meta_check;
  ALTER TABLE preferencias_avisos
      ADD CONSTRAINT preferencias_avisos_dias_lembrete_meta_check CHECK (dias_lembrete_meta IN (7, 15, 30));
  ```

  O `DEFAULT 30` das duas colunas continua valendo nos dois conjuntos.
- O cálculo não muda: `DerivacaoAvisosService` já usa `hoje.minusDays(...)` com o valor escolhido, então
  7 gera o aviso `META_SEM_PRECO` para a meta acompanhada sem preço novo há 7 dias ou mais.
- Atualizar a descrição de `GET`/`PUT /avisos/preferencias` em `AvisoDocs` (hoje diz os lembretes "de
  15, 30, 60 ou 90 dias") e o `@Schema` dos dois campos, se listarem os valores.
- Teste do `PreferenciasAvisosService`: 7 aceito em metas e recusado (`400`) em investimentos; 60
  aceito em investimentos e recusado em metas; 90 recusado nos dois.

**Quem usa no frontend:** os seletores ao lado de "Metas sem preço novo" e "Investimentos sem
atualização" em Configurações (`PainelPreferenciasAvisos`). Enquanto o PrismaAPI não aceitar 7 dias em
metas, escolher essa opção mostra o erro do servidor em toast e o seletor volta ao valor anterior.

---

## Checklist

- [ ] `PreferenciasAvisosService.validar` com conjuntos separados para investimentos e metas
- [ ] Migração `V3.0` levando os valores que saíram ao maior prazo válido e trocando os dois `CHECK`
- [ ] `AvisoDocs` e `@Schema` com os valores novos
- [ ] Teste do serviço cobrindo os dois conjuntos
