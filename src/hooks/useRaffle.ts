import { useFamily } from './useFamily';
import type { FamilyPrize, Member } from '../types';

function resolveHero(members: Member[]): Member | null {
  const kids = members.filter(m => m.role === 'child');
  if (!kids.length) return null;
  return kids.reduce((b, m) => (m.points > b.points ? m : b), kids[0]);
}

export function useRaffle() {
  const { family, isLoading } = useFamily();

  // 'prizes' (não 'selectedPrizes') — alinhado com RaffleScreen
  const prizes        = (family?.prizes ?? []).filter(p => p.selected);
  const hero          = resolveHero(family?.members ?? []);
  const pointsToMoney = family?.pointsToMoney ?? 0;

  function drawPrize(): FamilyPrize | null {
    if (!prizes.length) return null;
    return prizes[Math.floor(Math.random() * prizes.length)];
  }

  return { hero, prizes, pointsToMoney, isLoading, drawPrize };
}