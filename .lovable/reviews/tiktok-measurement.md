# Integração TikTok

- Pixel ID fornecido pelo usuário e credencial Events API salvos no armazenamento seguro; nenhum token em código.
- Reutilizados ViewContent, InitiateCheckout, AddPaymentInfo, PlaceAnOrder e Purchase. Purchase exige aprovação autoritativa e compartilha event_id entre navegador e servidor.
- Escolha confirmada: sem aviso, bloquear em regiões de consentimento ou desconhecidas; GPC e recusa explícita bloqueiam. Sem correspondência por e-mail/telefone.
- Bloqueio publicitário registrado no visitante e no momento do pedido; ambos precisam permitir envios posteriores. Histórico sem essa evidência fica bloqueado.
- Testes: 35 verificações aprovadas. Navegador com localização desconhecida não carrega Pixel. Localização BR controlada carregou o SDK correto uma vez (HTTP 200) e a ação real de abrir endereço gerou InitiateCheckout, sem Purchase.
- Recebimento de eventos no gerenciador TikTok, atribuição, elegibilidade de otimização e compra real não verificados. Nenhum evento Purchase sintético nem cobrança gerados.
- Publicação e posterior verificação de compra real permanecem pendentes; isso não autoriza gasto de campanha.