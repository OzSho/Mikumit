import type { Shelter, ShelterType } from './types'

export function capacityFromArea(areaM2: number, m2PerPerson: number): number {
  if (!Number.isFinite(areaM2) || areaM2 < 0) return 0
  if (!Number.isFinite(m2PerPerson) || m2PerPerson <= 0) return 0

  const capacity = Math.floor(areaM2 / m2PerPerson)
  return Number.isFinite(capacity) ? capacity : 0
}

export function areaFromCapacity(people: number, m2PerPerson: number): number {
  if (!Number.isFinite(people) || people < 0) return 0
  if (!Number.isFinite(m2PerPerson) || m2PerPerson <= 0) return 0

  const area = people * m2PerPerson
  return Number.isFinite(area) ? area : 0
}

export function resolveShelterCapacity(
  shelter: Shelter,
  type: ShelterType
): { areaM2: number; capacityPeople: number } {
  if (shelter.capacitySource === 'people') {
    const capacityPeople = sanitizeNonNegative(shelter.capacityPeople)
    return {
      areaM2: areaFromCapacity(capacityPeople, type.m2PerPerson),
      capacityPeople
    }
  }

  const rawArea = shelter.areaM2 ?? type.defaultAreaM2 ?? 0
  const areaM2 = sanitizeNonNegative(rawArea)
  const derivedCapacity = capacityFromArea(areaM2, type.m2PerPerson)
  if (shelter.customFootprint !== undefined) {
    const storedCapacity = sanitizeNonNegative(shelter.capacityPeople)
    return {
      areaM2,
      capacityPeople: Math.min(derivedCapacity, Math.floor(storedCapacity))
    }
  }
  return {
    areaM2,
    capacityPeople: derivedCapacity
  }
}

function sanitizeNonNegative(value: number): number {
  return Number.isFinite(value) && value >= 0 ? value : 0
}
