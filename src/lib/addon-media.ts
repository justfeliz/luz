import arvore_verde_120 from '@/assets/natal/arvore-verde-120.jpg.asset.json';
import arvore_verde_grande from '@/assets/natal/arvore-verde-grande.jpg.asset.json';
import arvore_nevada_120 from '@/assets/natal/arvore-nevada-120.jpg.asset.json';
import arvore_nevada_grande from '@/assets/natal/arvore-nevada-grande.jpg.asset.json';
import arvore_2 from '@/assets/natal/arvore-2.jpg.asset.json';
import arvore_3 from '@/assets/natal/arvore-3.jpg.asset.json';
import arvore_4 from '@/assets/natal/arvore-4.jpg.asset.json';
import arvore_5 from '@/assets/natal/arvore-5.jpg.asset.json';
import arvore_6 from '@/assets/natal/arvore-6.jpg.asset.json';
import arvore_7 from '@/assets/natal/arvore-7.jpg.asset.json';
import arvore_8 from '@/assets/natal/arvore-8.jpg.asset.json';
import arvore_9 from '@/assets/natal/arvore-9.jpg.asset.json';
import garden_1_jpg from '@/assets/natal/garden-1.jpg.asset.json';
import garden_2_jpg from '@/assets/natal/garden-2.jpg.asset.json';
import garden_3_jpg from '@/assets/natal/garden-3.jpg.asset.json';
import garden_4_jpg from '@/assets/natal/garden-4.jpg.asset.json';
import luzes_jardim_demo_1_mp4 from '@/assets/natal/luzes-jardim-demo-1.mp4.asset.json';
import luzes_jardim_demo_2_mp4 from '@/assets/natal/luzes-jardim-demo-2.mp4.asset.json';
import luzes_jardim_demo_3_mp4 from '@/assets/natal/luzes-jardim-demo-3.mp4.asset.json';
import luzes_jardim_demo_4_mp4 from '@/assets/natal/luzes-jardim-demo-4.mp4.asset.json';
import projetor_solar_demo_mp4 from '@/assets/natal/projetor-solar-demo.mp4.asset.json';
import santa_1_jpg from '@/assets/natal/santa-1.jpg.asset.json';
import santa_2_jpg from '@/assets/natal/santa-2.jpg.asset.json';
import santa_3_jpg from '@/assets/natal/santa-3.jpg.asset.json';
import santa_4_jpg from '@/assets/natal/santa-4.jpg.asset.json';
import solar_1_jpg from '@/assets/natal/solar-1.jpg.asset.json';
import solar_2_jpg from '@/assets/natal/solar-2.jpg.asset.json';
import solar_3_jpg from '@/assets/natal/solar-3.jpg.asset.json';
import solar_4_jpg from '@/assets/natal/solar-4.jpg.asset.json';
import type { AddonId } from '@/lib/checkout-rules';

/** Extra gallery photos (after the main addonImage) and demo videos per store product. */
export const addonGallery: Partial<Record<AddonId, string[]>> = {
  'lanterna-ultra-brilho': ['/produto/lanterna-branco.jpg', '/produto/lanterna-madeira.jpg', '/produto/lanterna-baterias.jpg', '/produto/lanterna-bateria-mao.jpg'],
  'projetor-papai-noel': [santa_1_jpg, santa_2_jpg, santa_3_jpg, santa_4_jpg].map(a => a.url),
  'projetor-solar-natal': [solar_1_jpg, solar_2_jpg, solar_3_jpg, solar_4_jpg].map(a => a.url),
  'luzes-jardim-natal': [garden_1_jpg, garden_2_jpg, garden_3_jpg, garden_4_jpg].map(a => a.url),
  'arvore-natal-kit': [arvore_2, arvore_3, arvore_4, arvore_5, arvore_6, arvore_7, arvore_8, arvore_9].map(a => a.url),
};

/** Wider captioned images shown below the product description. */
export const addonCreatives: Partial<Record<AddonId, string[]>> = {
  'lanterna-ultra-brilho': ['/produto/creative-1.jpg', '/produto/creative-2.jpg', '/produto/creative-3.jpg', '/produto/creative-4.jpg', '/produto/creative-5.jpg', '/produto/creative-6.jpg'],
};

export const addonVideos: Partial<Record<AddonId, string[]>> = {
  'projetor-solar-natal': [projetor_solar_demo_mp4.url],
  'luzes-jardim-natal': [luzes_jardim_demo_1_mp4, luzes_jardim_demo_2_mp4, luzes_jardim_demo_3_mp4, luzes_jardim_demo_4_mp4].map(a => a.url),
};

/** Photo for the chosen Christmas tree height and color. */
export const treeVariantImage = (size: string, color: string) => (color === 'Nevada' ? (size === '120cm' ? arvore_nevada_120 : arvore_nevada_grande) : (size === '120cm' ? arvore_verde_120 : arvore_verde_grande)).url;
