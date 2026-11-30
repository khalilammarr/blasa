import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import type { DepartRepository } from '../departs/depart.repository.js';
import type { ReservationRepository } from './reservation.repository.js';
import { DUREE_TENUE_MS, ReservationService } from './reservation.service.js';

describe('ReservationService.reserver', () => {
  const maintenant = new Date('2026-11-24T08:00:00Z');
  let m: { existsBy: ReturnType<typeof vi.fn>; findOneOrFail: ReturnType<typeof vi.fn> };
  let departs: { prendrePlaces: ReturnType<typeof vi.fn> };
  let reservations: { creer: ReturnType<typeof vi.fn> };
  let service: ReservationService;

  beforeEach(() => {
    m = { existsBy: vi.fn(), findOneOrFail: vi.fn() };
    departs = { prendrePlaces: vi.fn() };
    reservations = { creer: vi.fn(async (_m: unknown, r: object) => ({ id: 7, ...r })) };
    const ds = { transaction: (travail: (manager: typeof m) => unknown) => travail(m) };
    service = new ReservationService(
      ds as unknown as DataSource,
      departs as unknown as DepartRepository,
      reservations as unknown as ReservationRepository,
    );
  });

  it.each([0, 5, 1.5])('refuse %s place(s) sans toucher à la base', async (n) => {
    await expect(service.reserver(42, n, 1, maintenant)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(departs.prendrePlaces).not.toHaveBeenCalled();
  });

  it('répond « complet » (409) quand le départ existe mais que les places manquent', async () => {
    departs.prendrePlaces.mockResolvedValue(false);
    m.existsBy.mockResolvedValue(true);
    await expect(service.reserver(42, 2, 1, maintenant)).rejects.toBeInstanceOf(ConflictException);
    expect(reservations.creer).not.toHaveBeenCalled();
  });

  it('répond 404 pour un départ inconnu', async () => {
    departs.prendrePlaces.mockResolvedValue(false);
    m.existsBy.mockResolvedValue(false);
    await expect(service.reserver(999, 1, 1, maintenant)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('tient les places 5 minutes, au tarif de la ligne, en millimes', async () => {
    departs.prendrePlaces.mockResolvedValue(true);
    m.findOneOrFail.mockResolvedValue({
      capacite: 8,
      placesOccupees: 7,
      ligne: { tarifMillimes: 12500 },
    });

    const r = await service.reserver(42, 2, 1, maintenant);

    expect(r).toEqual({
      reservationId: 7,
      departId: 42,
      nbPlaces: 2,
      montantMillimes: 25000,
      expireA: new Date(maintenant.getTime() + DUREE_TENUE_MS),
      placesLibres: 1,
    });
    expect(reservations.creer.mock.calls[0][1]).toMatchObject({ statut: 'TENUE', voyageurId: 1 });
  });
});
