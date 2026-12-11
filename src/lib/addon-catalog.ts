import jacket from '@/assets/addon-norisk-tornado.webp.asset.json';
import kit from '@/assets/addon-kit-vonixx.jpg.asset.json';
import athlon from '@/assets/addon-athlon-m250x.webp.asset.json';
import compressor from '@/assets/addon-mini-compressor.webp.asset.json';
import charger from '@/assets/addon-carregador-bateria.webp.asset.json';
import comunicador from '@/assets/addon-comunicador.webp.asset.json';
import luva from '@/assets/addon-luva-ndk.webp.asset.json';
import lona from '@/assets/addon-lona-moto.webp.asset.json';
import cavalete from '@/assets/addon-cavalete.webp.asset.json';
import bomba from '@/assets/addon-mini-bomba.webp.asset.json';
import lavadora from '@/assets/addon-lavadora-vonder.webp.asset.json';
import liquidificador from '@/assets/mondial-liquidificador-l99.jpg.asset.json';
import arroz from '@/assets/mondial-panela-arroz-bianca.jpg.asset.json';
import pressao from '@/assets/mondial-panela-pressao-pe60.jpg.asset.json';
import multiprocessador from '@/assets/mondial-multiprocessador-turbo-chef.jpg.asset.json';
import frigideiras from '@/assets/tramontina-frigideiras-caribe.jpg.asset.json';
import mixer from '@/assets/mondial-mixer-m14.jpg.asset.json';
import cesto from '@/assets/cesto-silicone-quadrado.jpg.asset.json';
import santa from '@/assets/projetor-papai-noel.png.asset.json';
import solar from '@/assets/projetor-solar-natal.png.asset.json';
import garden from '@/assets/luzes-jardim-natal.webp.asset.json';
import arvore from '@/assets/natal/arvore-1.jpg.asset.json';
import type { AddonId } from '@/lib/checkout-rules';

export const addonImage: Record<AddonId, string> = { 'lanterna-ultra-brilho': '/produto/lanterna-uso.jpg', 'bateria-extra-18650': '/produto/bateria-extra.jpg', 'projetor-papai-noel': santa.url, 'projetor-solar-natal': solar.url, 'luzes-jardim-natal': garden.url, 'arvore-natal-kit': arvore.url, 'frigideiras-caribe': frigideiras.url, 'mixer-m14': mixer.url, 'cesto-silicone': cesto.url, jacket: jacket.url, lavadora: lavadora.url, 'wash-kit': kit.url, athlon: athlon.url, compressor: compressor.url, charger: charger.url, comunicador: comunicador.url, luva: luva.url, lona: lona.url, cavalete: cavalete.url, 'mini-bomba': bomba.url, 'liquidificador-l99': liquidificador.url, 'panela-arroz-bianca': arroz.url, 'panela-pressao-pe60': pressao.url, 'multiprocessador-turbo-chef': multiprocessador.url, 'liquidificador-promo': liquidificador.url };

export const addonShort: Record<AddonId, string> = {
  'projetor-papai-noel': 'Papai Noel de 2 m projetado · Controle remoto · Estaca de jardim',
  'projetor-solar-natal': 'Energia solar · À prova d\'água · Sem instalação',
  'arvore-natal-kit': '120, 150 ou 180 cm · Verde ou Nevada · Até 58 itens',
  'lanterna-ultra-brilho': '58000 lumens · LED Cree T6 · 2 baterias 18650 · Carregadores bivolt e veicular',
  'bateria-extra-18650': 'Bateria 18650 extra · Compatível com a lanterna · 1 unidade',
  'luzes-jardim-natal': 'Cenas animadas · Controle pelo app · Solar e à prova d\'água',
  'frigideiras-caribe': '3 peças · Alumínio · Antiaderente Starflon Max · Preto',
  'mixer-m14': '3 em 1 · Mixer, miniprocessador e batedor · 127V',
  'cesto-silicone': '20 × 20 cm · Quadrado com alças · Air Fryer e micro-ondas',
  'liquidificador-l99': '550W · 2,2L · 3 velocidades + pulsar · Preto · 110V',
  'liquidificador-promo': '550W · 2,2L · 3 velocidades + pulsar · Preto · 110V',
  'panela-arroz-bianca': '5 xícaras · 400W · Função aquecer e cesto a vapor · Branca · 110V',
  'panela-pressao-pe60': '6L · 1000W · 14 funções programadas · Preto/Inox · 127V',
  'multiprocessador-turbo-chef': '9 em 1 · 1000W · Jarra de 3,2L · Preto · 110V',
  jacket: 'Impermeável · Masculina',
  lavadora: '1600 lbf/pol² · Ideal para lavar a moto em casa',
  'wash-kit': 'V-floc, Intense, Hidracouro, Higicouro, Sintra e Tok Final',
  athlon: 'Pops and Bangs, Two Step, Quickshifter e ajuste pelo celular',
  compressor: 'Calibra pneus de moto, carro e bike · Recarregável',
  charger: 'Recupera baterias de 4Ah a 100Ah · Moto e carro',
  comunicador: 'Kit com 2 · Alcance de 1500 m · Bateria de 25 h',
  luva: 'Forro térmico, palma em camurça e faixa refletiva',
  lona: 'Protege contra sol, chuva e poeira',
  cavalete: 'Aço reforçado · Para manutenção e corrente',
  'mini-bomba': 'Display digital · Para pneus, bolas e infláveis',
};

export const addonDetails: Record<AddonId, string[]> = {
  'projetor-papai-noel': ['Projetor holográfico que mostra um Papai Noel de até 2 metros de altura na sua fachada, janela ou parede.', 'Acompanha controle remoto para trocar as animações e ligar ou desligar à distância.', 'Montagem fácil com estaca de jardim, sem ferramentas.', 'Ideal para decorar a frente da casa no Natal.'],
  'projetor-solar-natal': ['Projetor de Natal MerryDecor carregado por energia solar, sem fios nem tomada.', 'Resistente à chuva e ao tempo, feito para ficar ao ar livre.', 'Dois desenhos disponíveis: flocos de neve e Natal.', 'Não precisa de instalação: é só fincar no jardim.'],
  'arvore-natal-kit': ['Kit completo de árvore de Natal: árvore cheia, pisca-pisca LED, ponteira estrela e enfeites. Monte sua decoração em minutos.', 'Escolha a altura (120, 150 ou 180 cm), a cor (Verde ou Nevada) e a voltagem do pisca (110V ou 220V).', 'Kit 120 cm – 46 itens: árvore premium 110 galhos, pisca-pisca LED, ponteira estrela, 8 bolas vermelhas + 8 douradas, 6 bengalas, 1 festão e 12 laços.', 'Kit 150 cm – 58 itens: árvore, pisca-pisca LED, ponteira estrela, 12 bolas (5 cm), 6 bengalas, 1 festão, 12 tambores, 12 pacotinhos de presente e 12 laços.', 'Kit 180 cm – 58 itens: árvore, pisca LED 8 funções sequenciais, ponteira estrela, 12 bolas (5 cm), 6 bengalas, 1 festão, 12 tambores, 12 pacotinhos de presente e 12 laços.', 'Enviado exatamente como escolhido nas variações.'],
  'bateria-extra-18650': ['Bateria recarregável 18650 avulsa.', 'Compatível com a lanterna Ultra Brilho.', 'A lanterna já acompanha 2 baterias; esta é uma unidade extra.'],
  'lanterna-ultra-brilho': [
    'Potência extrema: 58.000 lumens e LED Cree T6 para iluminação superior em qualquer ambiente.',
    'Versatilidade total: foco ajustável e modos Alto/Baixo/SOS, ideal para caça ou falta de luz.',
    'Pronta para aventura: inclui 2 baterias recarregáveis 18650 e carregadores bivolt (110V/220V) e veicular para uso contínuo.',
    'Construção robusta: corpo em alumínio e LED com vida útil superior a 100.000 horas.',
    'Design inteligente com PCB que proporciona melhor consumo de energia.',
    'Especificações: 2 baterias 18650, 417 g com baterias, 16 cm de comprimento, 6 cm de diâmetro.',
    'Itens inclusos: 1 lanterna, 1 carregador bivolt, 1 carregador veicular e 2 baterias recarregáveis.',
    'Garantia do fornecedor: 3 meses.',
  ],
  'luzes-jardim-natal': ['Luzes de jardim JollyPorch com cenas animadas de Natal: trenó do Papai Noel, boneco de neve e mais.', 'Controle os desenhos e efeitos pelo aplicativo gratuito no celular.', 'Energia solar e à prova d\'água para uso externo.', 'Monta em poucos minutos.'],
  'frigideiras-caribe': ['Jogo de frigideiras Tramontina Caribe preto com 3 peças.', 'Corpo de alumínio, revestimento interno antiaderente Starflon Max e acabamento externo em poliéster.', 'Modelo 20297009.'],
  'mixer-m14': ['Mixer Mondial Turbo 3 em 1 M-14, 127V.', 'Reúne mixer, miniprocessador e batedor de claras para preparar diferentes receitas.', 'Acompanha acessórios removíveis para misturar, triturar e bater.'],
  'cesto-silicone': ['Panela/cesto de silicone quadrado, 20 × 20 cm, com alças.', 'Forma para Air Fryer e micro-ondas.', 'Confira o espaço interno do seu aparelho antes de usar.'],
  'liquidificador-l99': ['Liquidificador Mondial Turbo Power L-99 FB, na cor preta, 110V.', 'Potência de 550W e capacidade total de 2,2 litros para sucos, vitaminas e molhos.', '3 velocidades e função pulsar para controlar a textura dos alimentos.', 'Copo em San Cristal resistente a quedas e riscos, transparente e que não retém cheiro ou cor.', 'Lâminas em aço inox resistentes à ferrugem.'],
  'liquidificador-promo': ['Liquidificador Mondial Turbo Power L-99 FB, na cor preta, 110V.', 'Potência de 550W e capacidade total de 2,2 litros para sucos, vitaminas e molhos.', '3 velocidades e função pulsar para controlar a textura dos alimentos.', 'Copo em San Cristal resistente a quedas e riscos, transparente e que não retém cheiro ou cor.', 'Lâminas em aço inox resistentes à ferrugem.'],
  'panela-arroz-bianca': ['Panela de Arroz Mondial Bianca Rice 5 NPE-05-5X, branca, 400W, 110V.', 'Capacidade para 5 xícaras de arroz; também prepara risotos, legumes e arroz doce.', 'Função aquecer automática mantém o alimento quentinho por até 8 horas.', 'Acompanha cesto Cozi Vapor para preparar legumes e verduras no vapor.', 'Válvula de saída de vapor para liberar o excesso durante o cozimento.'],
  'panela-pressao-pe60': ['Panela de Pressão Elétrica Mondial Master Cooker PE60, 6 litros, acabamento preto e inox, 127V.', 'Potência de 1000W e painel digital com 14 funções programadas e ajuste manual de tempo.', 'Prepare feijão, arroz, carnes, sopas, legumes, refogados e doces.', 'Timer para programação com até 24 horas de antecedência, desligamento automático e função manter aquecido.', 'Cuba removível antiaderente facilita a limpeza; tampa com alça antitérmica e trava de segurança.'],
  'multiprocessador-turbo-chef': ['Multiprocessador Mondial Turbo Chef MPN-01-BF, 9 em 1, preto, 110V.', 'Potência de 1000W para triturar alimentos consistentes e preparar massas pesadas.', 'Jarra do processador com capacidade total de 3,2 litros, além da jarra de liquidificador.', 'Inclui lâmina picadora, fatiador, ralador, palitador, espremedor, batedor, emulsificador e filtro.', '2 velocidades e função turbo; peças removíveis para facilitar a limpeza.'],
  jacket: ['Jaqueta corta-vento impermeável Norisk Tornado.', 'Tamanhos do S ao 3XL.', 'Ideal para usar com o capacete no dia a dia.'],
  lavadora: ['Lavadora de alta pressão Vonder LAV 1600.', 'Pressão de 1600 lbf/pol², leve e fácil de guardar.', 'Acompanha mangueira de alta pressão e pistola com lança.'],
  'wash-kit': ['Kit completo de lavagem Vonixx com acessórios Yamase.', 'Inclui V-floc, Intense, Hidracouro, Higicouro, Sintra e Tok Final.'],
  athlon: ['Módulo de injeção eletrônica programável Athlon M250X.', 'Funções: lenta Two Step, Pops and Bangs, malha fechada, controle de largada e quickshifter.', 'Ajuste em tempo real pelo celular. Compatível com Honda monocilíndricas (CG, Bros, XRE, Biz e outras).'],
  compressor: ['Mini compressor digital portátil Cartel Barber Shop.', 'Calibrador digital com display LCD e lanterna LED.', 'Recarregável, compacto, para carro, moto e bicicleta.'],
  charger: ['Carregador inteligente de bateria Woosh 12V 6A, bivolt.', 'Recupera baterias de 4Ah a 100Ah.', 'Proteção contra curto-circuito e sobrecarga.'],
  comunicador: ['Intercomunicador V6 Plus Bluetooth 5.2, kit com 2 unidades.', 'Alcance de até 1500 m entre pilotos.', 'Bateria de até 25 h, atende chamadas, GPS e música.'],
  luva: ['Luva impermeável NDK Sport para chuva e frio.', 'Três camadas: espuma térmica, látex impermeável e nylon emborrachado.', 'Palma em camurça, faixa refletiva e punho com velcro.'],
  lona: ['Capa para cobrir moto, impermeável.', 'Protege contra sol, chuva, poeira e arranhões.', 'Elástico na barra para melhor encaixe.'],
  cavalete: ['Cavalete central universal para motos cross, trilha e off-road.', 'Estrutura em aço reforçado.', 'Facilita limpeza, troca de pneu e ajuste de corrente.'],
  'mini-bomba': ['Mini bomba compressor de ar portátil e recarregável.', 'Display digital, para pneus de bicicleta, moto, carro e bolas.', 'Acompanha bicos adaptadores e cabo USB.'],
};

/** What the customer receives in the box. */
export const addonIncludes: Partial<Record<AddonId, string[]>> = {
  'lanterna-ultra-brilho': [
    '1 lanterna Ultra Brilho 58.000 lumens',
    '1 carregador bivolt 110V/220V',
    '1 carregador veicular',
    '2 baterias recarregáveis 18650',
  ],
};
