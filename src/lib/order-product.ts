import { addonIds, addonNames, standaloneCents, standaloneListCents, validStandaloneOption, unitPrice, oldPrice, type AddonId } from './checkout-rules';

export function standaloneId(option: string): AddonId | undefined {
  const id = option.split(' · ')[0]?.replace(/^produto:/, '');
  return option.startsWith('produto:') ? addonIds.find(value => value === id) : undefined;
}
export function validProductOption(option: string) {
  const id = standaloneId(option);
  if (!id) return false;
  return validStandaloneOption(id, option);
}
export function orderProduct(option: string) {
  const id = standaloneId(option);
  return id ? { id, contentId: id, name: addonNames[id], price: standaloneCents(id, option) / 100, listPrice: standaloneListCents(id, option) / 100 } : { id: undefined, contentId: 'capacete-norisk-ls2', name: option === 'Capacete' ? 'Capacete Norisk / LS2' : `Capacete ${option.split(' · ')[0]}`, price: unitPrice, listPrice: oldPrice };
}