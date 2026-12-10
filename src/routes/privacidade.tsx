import { createFileRoute, Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
export const Route = createFileRoute('/privacidade')({
  head: () => ({ meta: [
    { title: 'Privacidade | Luzevela' },
    { name: 'description', content: 'Uso de dados de navegação, pedidos e medição de anúncios na Luzevela.' },
    { property: 'og:title', content: 'Privacidade | Luzevela' },
    { property: 'og:description', content: 'Informações sobre dados de compra e medição de anúncios.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }), component: Privacy,
});
function Privacy() {
  return <main className="mx-auto max-w-2xl space-y-6 px-5 py-8 text-foreground">
    <h1 className="text-2xl font-bold">Privacidade</h1>
    <section className="space-y-2"><h2 className="font-semibold">Compra e entrega</h2><p>Nome, contato, CPF/CNPJ, endereço e dados do pedido são usados para processar pagamento, entrega e atendimento. O processador de pagamentos recebe os dados necessários à cobrança. Os pedidos são acessíveis somente à administração autorizada.</p></section>
    <section className="space-y-2"><h2 className="font-semibold">Atendimento ao vivo</h2><p>Registramos etapa da visita, página, horário de interação, aparelho, IP, localização aproximada e origem do acesso. Os campos preenchidos no checkout podem aparecer ao vivo no painel administrativo; o documento é parcialmente mascarado nessa visualização. A localização por IP pode ser consultada no serviço ipwho.is. Esses dados permitem acompanhar o funil e identificar dificuldades na compra.</p></section>
    <section className="space-y-2"><h2 className="font-semibold">TikTok e anúncios</h2><p>Quando permitido, o TikTok recebe eventos de visita, checkout, geração de Pix e pagamento confirmado, com produto, valor, identificadores de evento e clique, IP e informações do navegador, para medir campanhas e otimizar anúncios. Gerar Pix não equivale a uma venda paga. Não exibimos aviso de consentimento: os eventos ficam desligados na UE/EEE, Reino Unido, Suíça, Canadá, territórios abrangidos e quando a localização não pode ser determinada. E-mail e telefone não são enviados para correspondência publicitária sem aceite explícito registrado.</p><p>O sinal Global Privacy Control do navegador bloqueia o envio publicitário. O bloqueio é registrado na visita e no momento do pedido; envios posteriores de compras aprovadas verificam também o bloqueio atual da visita. O envio pelo servidor recupera apenas eventos permitidos que o navegador não conseguiu enviar, nunca eventos de visitantes bloqueados.</p></section>
    <section className="space-y-2"><h2 className="font-semibold">Seus direitos</h2><p>Você pode solicitar informações, correção ou exclusão dos seus dados à loja. Alguns registros precisam ser conservados para obrigações legais e processamento do pedido. O responsável, o canal específico para solicitações e os prazos de retenção precisam ser informados pela loja antes da divulgação comercial.</p></section>
    <Button asChild variant="outline"><Link to="/">Voltar à loja</Link></Button>
  </main>;
}