import type { AddonId } from '@/lib/checkout-rules';
import julianaPhoto from '@/assets/reviews/avaliacao-juliana.jpg.asset.json';
import patriciaPhoto from '@/assets/reviews/avaliacao-patricia.jpg.asset.json';
import julianaTree from '@/assets/reviews/arvore-cliente-juliana.jpg.asset.json';
import carlosTree from '@/assets/reviews/arvore-cliente-carlos.jpg.asset.json';
import patriciaTree from '@/assets/reviews/arvore-cliente-patricia.jpg.asset.json';
import carlosPhoto from '@/assets/reviews/avaliacao-carlos.jpg.asset.json';

export type AddonReview = { n: string; t: string; item?: string; photo?: string; image?: string };
export type AddonReviewSet = { total: number; rating: string; list: AddonReview[] };

export const addonReviews: Partial<Record<AddonId, AddonReviewSet>> = {
  'projetor-papai-noel': { total: 914, rating: '4.8', list: [
    { n: 'Patrícia L.', t: 'As crianças ficaram encantadas com o Papai Noel na parede. Os vizinhos pararam pra ver.' },
    { n: 'Rodrigo M.', t: 'Montei em 5 minutos com a estaca. O controle facilita muito.' },
    { n: 'Fernanda C.', t: 'A projeção é grande e nítida à noite. Chegou bem embalado.' },
  ] },
  'projetor-solar-natal': { total: 73, rating: '4.8', list: [
    { n: 'Aline S.', t: 'Não precisa de tomada, carrega de dia e acende sozinho à noite. Amei.' },
    { n: 'Carlos E.', t: 'Pegou chuva e continuou funcionando perfeitamente.' },
    { n: 'Bianca R.', t: 'Os flocos de neve ficam lindos na fachada.' },
  ] },
  'arvore-natal-kit': { total: 2841, rating: '4.9', list: [
    { n: 'Juliana P.', photo: julianaPhoto.url, image: julianaTree.url, item: '150cm · Verde · 220V', t: 'Árvore bem cheia e veio com todos os enfeites. Montei em meia hora!' },
    { n: 'Carlos E.', photo: carlosPhoto.url, image: carlosTree.url, item: '180cm · Nevada · 110V', t: 'A nevada é linda, ficou o destaque da sala. O pisca tem vários efeitos.' },
    { n: 'Patrícia M.', photo: patriciaPhoto.url, image: patriciaTree.url, item: '120cm · Verde · 110V', t: 'Ótima para apartamento. Chegou bem embalada.' },
  ] },
  'luzes-jardim-natal': { total: 3652, rating: '4.9', list: [
    { n: 'Renata B.', t: 'O jardim parece outro! As cenas animadas são muito bonitas.' },
    { n: 'Thiago V.', t: 'Trocar os desenhos pelo app é muito divertido. Fácil de montar.' },
    { n: 'Mariana T.', t: 'Melhor decoração de Natal que já comprei.' },
  ] },
  jacket: { total: 87, rating: '4.8', list: [
    { n: 'Rafael S.', item: 'Tam M', t: 'Peguei chuva forte voltando do trabalho e não molhou nada por dentro. Original Norisk, etiqueta certinha.' },
    { n: 'Marcos P.', item: 'Tam G', t: 'Tamanho veio certo, corta muito bem o vento na estrada. Chegou antes do prazo.' },
    { n: 'Juliana R.', item: 'Tam S', t: 'Comprei pro meu marido, ele amou. Leve e dá pra dobrar e guardar no baú.' },
  ] },
  lavadora: { total: 64, rating: '4.7', list: [
    { n: 'Diego A.', t: 'Lavo a moto toda semana com ela, pressão boa e não ocupa espaço. Vonder original na caixa lacrada.' },
    { n: 'Paulo H.', t: 'Tirou o barro da trilha fácil. Mangueira e pistola vieram completas.' },
    { n: 'Camila F.', t: 'Uso pra moto e pro quintal. Chegou rápido e bem embalada.' },
  ] },
  'wash-kit': { total: 52, rating: '4.9', list: [
    { n: 'Lucas M.', t: 'Kit completo, a moto ficou brilhando. O Tok Final deixa um acabamento muito bom.' },
    { n: 'André T.', t: 'Produtos Vonixx originais, cheiro ótimo. Vale muito pelo preço.' },
    { n: 'Bruno C.', t: 'Usei no banco de couro o Hidracouro, ficou novo. Recomendo.' },
  ] },
  athlon: { total: 41, rating: '4.8', list: [
    { n: 'Wesley N.', item: 'CG 160', t: 'Instalei na minha CG, o pipoco ficou top e o ajuste pelo celular é fácil.' },
    { n: 'Thiago L.', item: 'Bros 160', t: 'Moto ficou mais esperta na saída. Veio lacrado e com manual.' },
    { n: 'Felipe G.', t: 'O quickshifter funciona redondo. Entrega rápida.' },
  ] },
  compressor: { total: 73, rating: '4.7', list: [
    { n: 'Gabriel O.', t: 'Calibra o pneu da moto em menos de um minuto. Cabe embaixo do banco.' },
    { n: 'Renata V.', t: 'Display fácil de ler e a lanterna ajuda à noite. Bateria dura bastante.' },
    { n: 'Eduardo B.', t: 'Já me salvou de um pneu baixo na estrada. Compra certa.' },
  ] },
  charger: { total: 38, rating: '4.6', list: [
    { n: 'Rodrigo K.', t: 'Recuperou a bateria da moto que estava parada há meses. Funciona muito bem.' },
    { n: 'Sérgio D.', t: 'Bivolt e desliga sozinho quando carrega. Uso no carro também.' },
    { n: 'Leandro F.', t: 'Chegou bem embalado, fácil de usar.' },
  ] },
  comunicador: { total: 69, rating: '4.8', list: [
    { n: 'Vinícius A.', t: 'Uso com minha esposa na garupa, som limpo mesmo em velocidade. Veio o par certinho.' },
    { n: 'Henrique M.', t: 'GPS e música no fone, bateria aguentou a viagem inteira.' },
    { n: 'Patrícia S.', t: 'Fácil de instalar no capacete. Recomendo demais.' },
  ] },
  luva: { total: 58, rating: '4.7', list: [
    { n: 'Matheus R.', item: 'Tam M', t: 'Rodei na chuva e a mão ficou seca. Esquenta bem no frio.' },
    { n: 'Igor P.', item: 'Tam G', t: 'NDK original, acabamento caprichado e a faixa refletiva ajuda à noite.' },
    { n: 'Daniel T.', t: 'Boa pegada no manete, não escorrega.' },
  ] },
  lona: { total: 46, rating: '4.6', list: [
    { n: 'Carlos E.', t: 'Cobriu a moto inteira, o elástico segura bem no vento.' },
    { n: 'Fernanda L.', t: 'Moto fica na garagem aberta e agora não pega mais poeira.' },
    { n: 'Júnior S.', t: 'Material bom, não passou água na chuva.' },
  ] },
  cavalete: { total: 33, rating: '4.7', list: [
    { n: 'Alex B.', t: 'Firme, aguenta a moto de trilha sem balançar. Ajustar a corrente ficou fácil.' },
    { n: 'Ricardo N.', t: 'Aço grosso, bem feito. Chegou rápido.' },
    { n: 'Fábio M.', t: 'Uso pra lavar a moto, ajuda muito.' },
  ] },
  'mini-bomba': { total: 49, rating: '4.6', list: [
    { n: 'Pedro J.', t: 'Pequena e enche o pneu da bike e da moto rapidinho.' },
    { n: 'Aline C.', t: 'Display mostra a pressão certinha, desliga sozinha.' },
    { n: 'Gustavo R.', t: 'Veio com todos os bicos, carrega no USB. Ótima.' },
  ] },
};
