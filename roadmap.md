# Conferência funcional atual do painel
- [x] Conferir onze abas com login existente e celular sem transbordamento; visitante da loja aparece ao vivo, filtros de aparelho/origem e limpeza funcionam; cinco links gerados/copiadados; sair bloqueia retorno ao painel.
- [x] FruitFy e TikTok aceitam testes de conexão sem cobrança/evento; três análises IA retornam relatório; corrigida captura das chaves no momento da requisição, leitura falha não parece chave ausente, salvamentos simultâneos bloqueados; 244 testes passaram, compilação OK.
- [ ] Conferir detalhes/exportação de pedidos, abrir comprovante e aprovação: bloqueado por ausência de pedidos e comprovantes; não criados registros/pagamentos fictícios. Troca real de chaves/gateway, entrega e envio WhatsApp preservados para não alterar a operação; controles têm testes locais, não foram exercitados com dados reais.

# Gerador automático de links
- [x] Permitir colar apenas o link e gerar todos os parâmetros de campanha, preservando os existentes e opções avançadas.
- [x] Oito testes passaram; geração e cópia conferidas no painel com login existente, no computador e celular, sem erros de execução.

# Fluidez após UTMify
- [x] Medir galeria, rolagem, compra e digitação diretamente na Vercel e na prévia com CPU 4x mais lenta.
- [x] Reduzir trabalho e downloads das fotos: galeria começa com 2 originais, seção inferior com 0; fotos pequenas nas opções e conteúdo estático memoizado, sem alterar checkout, valores ou conversões.
- [x] Repetir navegação e digitação na Vercel/prévia com CPU 4x; Vercel sem erros, maior interação 72ms nas duas amostras. Prévia 280ms → 256ms (amostras não comprovam melhoria estatística). Galeria 12→11, originais ao rolar e zoom conferidos desktop/mobile; 218 testes passaram, caminho até endereço/Pix preservado.
- [ ] Aplicar as otimizações na Vercel: depende de atualização da publicação; a verificação direta acima avaliou a versão atualmente no ar.

# UTMify
- [x] Configurar acesso seguro; API aceitou validações waiting_payment e paid com isTest=true, sem registrar vendas fictícias.
- [x] Capturar os sete parâmetros completos, salvar com novos pedidos e enviar estados autoritativos através de fila com bloqueio temporário, conclusão atômica e reconciliação existente; preservar privacidade e pedidos antigos.
- [x] 218 testes passaram; checkout gerou Pix real de R$ 68,34, status pendente e QR conferidos; UTMify aceitou waiting_payment (HTTP 200) com todos os parâmetros persistidos. Nenhum pagamento realizado.
- [ ] Confirmar uma venda paga e atribuída no painel UTMify: depende de pagamento real, anúncios com parâmetros corretos e publicação na Lovable/Vercel; aceitação da API não comprova atribuição de campanha.

# Troca dos produtos da loja
- [x] Identificar e importar fotos dos quatro produtos enviados.
- [x] Substituir a vitrine da loja e as páginas correspondentes, preservando pedidos antigos.
- [x] Confirmar preços de venda conforme os links enviados.
- [x] Verificar navegação e resumo da compra dos quatro produtos no computador e no celular (sem gerar cobrança Pix).

# Adicionais de cozinha
- [x] Incluir a panela PE60 como primeiro adicional e primeiro produto da loja por R$ 72,00; verificar seleção e totais.
- [x] Importar fotos das frigideiras, mixer e cesto de silicone.
- [x] Trocar adicionais antigos pelos três itens com os preços informados, preservando a promoção do liquidificador e pedidos antigos.
- [x] Testar preços e seleção no resumo da compra no computador e celular, sem gerar cobrança Pix.

# Pixel do TikTok
- [x] Vincular o Pixel ID informado e configurar acesso seguro à Events API.
- [x] Verificar visitas e checkout, preservando Purchase somente após pagamento aprovado e bloqueio por privacidade.
- [ ] Confirmar recebimento de Purchase no TikTok após uma compra real: depende de pagamento aprovado e publicação; nenhuma cobrança ou compra fictícia gerada.

# FruitFy
- [x] Prosseguir sem PDF usando a integração existente e confirmar os campos da API por validação sem cobrança.
- [x] Atualizar o produto registrado nas cobranças e testar a conferência do pedido e valor (37 testes passaram).
- [x] Salvar token no formulário seguro e configurar a loja FruitFy; autorização aceita com resposta de validação dos cinco campos obrigatórios.
- [x] Ativar a FruitFy para novos pedidos e conferir o caminho até o resumo da compra.
- [x] Confirmar geração pelo checkout: FruitFy emitiu Pix de R$ 68,34 em 2,345 segundos, com QR Code e consulta retornando pendente; cobrança de teste não paga.
- [ ] Confirmar aprovação de pagamento: depende de pagamento real, que não foi realizado.

# Revisão da loja
- [x] Restringir a revisão aos erros que impedem gerar Pix e desfazer alterações de detalhes não solicitadas.
- [x] Conferir criação de Pix pelo caminho real de compra, sem alterar detalhes, preços ou dados existentes.
- [x] Executar 49 testes pertinentes e verificar ausência de erro de geração; nenhuma nova falha impeditiva reproduzida.

# Fluidez do site
- [x] Medir carregamento e identificar trabalho desnecessário: amostra de visitantes insuficiente para comparação estatística (LCP p75 2,83 s/11; FCP 4,27 s/24; INP 184 ms/9; CLS 0,0007/11).
- [x] Otimizar miniaturas (galeria: 83,5% menos bytes), isolar galeria e contador Pix, carregar pagamento durante endereço e limitar fonte do painel à sua página, preservando preços e geração Pix.
- [x] Verificar galeria, fotos ampliadas e compra no computador/celular; gerar Pix real no celular, QR e consulta pendente; 175 testes passaram. Nenhum pagamento realizado.
- [x] Verificar painel com sessão real: administrador configurado; dez abas conferidas no computador e celular, sem falhas nas consultas do painel.
- [ ] Confirmar melhora com tráfego publicado: depende de publicação e novas leituras; falhas de envio do serviço externo UTMify apareceram no navegador, sem impedir compra/Pix e sem alteração nessa integração.

# Verificação do painel
- [x] Conferir dez abas com administrador autenticado no computador/celular, filtros de pedido, exportação CSV e detalhes; leads ao vivo confirmados com visitante digitando e filtros de etapa/celular.
- [x] Testar conexões FruitFy e TikTok sem cobranças/eventos; três análises IA retornaram resultado; sair bloqueou novo acesso ao painel sem sessão.
- [x] Remover limites de 31 dias nos leads e 300 tentativas no histórico, paginar tentativas e corrigir página inválida após mudanças; recuperação de falha da consulta ao vivo; 178 testes passaram e compilação OK.
- [ ] Verificar abertura de comprovante real e aprovação manual: não há comprovante recebido e nenhum pagamento real; não foram fabricados documentos ou aprovações.
- [ ] Exercitar envio WhatsApp, mudança de entrega e troca de gateway com alteração real: preservados para evitar contatar clientes ou mudar operação durante auditoria; preparo e regras têm testes automatizados.

# SagacePay
- [x] Conferir a documentação oficial e a integração existente: chave protegida, valores em reais, idempotência, consulta e aviso por pedido já compatíveis.
- [x] Validar a chave da SagacePay sem criar cobrança e testar os contratos de criação e consulta; provedor aceitou a conexão e 11 testes pertinentes passaram.
- [x] Manter a FruitFy ativa, pois o usuário pediu somente o teste da SagacePay e não confirmou a troca.
- [x] Confirmar cobrança real da SagacePay pelo checkout: Pix de R$ 68,34 gerado em 9,56 s (provedor 7,90 s), código e QR válidos, identificador salvo e consulta pendente; nenhum pagamento realizado.
- [x] Restaurar a FruitFy após o teste; o pedido de teste permanece pendente e registra SagacePay como seu próprio gateway.

# Teste de gateways no painel
- [x] Adicionar seletor de gateway e geração administrativa de Pix de R$ 5,00 (valor escolhido pelo usuário após as recusas de R$ 1,00), sem trocar o gateway ativo ou criar pedidos/conversões.
- [x] Exibir tempo de resposta, QR Code, código Copia e Cola, transação e falhas seguras.
- [x] Validar permissões, valor, tempo e painel com administrador autenticado: 17 testes pertinentes passaram; SagacePay gerou em 7,45 s e FruitFy em 2,14 s, com QR Codes, nenhum pedido criado e FruitFy mantida ativa.

# Domínio Vercel
- [x] Identificar destino antigo nas compras e ausência de região para publicidade na Vercel.
- [x] Corrigir destino compartilhado e localização sem alterar permissões, gateway ativo ou pedidos anteriores.
- [x] Com o encaminhamento corrigido aplicado no navegador de teste, checkout da Vercel gerou Pix real de R$ 68,34 em 4,85s; pedido pendente lido no painel e dez abas abertas com conta temporária (acesso removido). Nenhum pagamento realizado.
- [x] Ler os caminhos de criação, renovação, consulta a cada 3s, webhook, reconciliação ativa a cada minuto, aprovação e envio TikTok; horário da primeira aprovação e deduplicação preservados.
- [ ] Validar no domínio sem substituição de encaminhamento: depende de publicação das correções na Vercel e Lovable; Purchase real depende de pagamento e aceite/atribuição no TikTok.