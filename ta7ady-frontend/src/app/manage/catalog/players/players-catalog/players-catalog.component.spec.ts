import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { describe, expect, it, afterEach } from 'vitest';
import { catalogRows, page, setupCatalog } from '../../../testing/manage-catalog-fixtures';

describe('PlayersCatalogComponent rendered Manage page delete behavior', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('renders its delete button, deletes its typed row, and removes the rendered row on reload', async () => {
    const { fixture, apiStub, httpMock } = await setupCatalog();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.textContent).toContain('players fixture');
    const button = root.querySelector('.del') as HTMLButtonElement | null;
    expect(button).not.toBeNull();
    button!.click();
    await Promise.resolve();
    expect(apiStub.del).toHaveBeenLastCalledWith('players', catalogRows.players.id);
    await Promise.resolve();
    await Promise.resolve();
    fixture.detectChanges();
    page(httpMock, 'players');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.textContent).not.toContain('players fixture');
    expect(() => httpMock.verify()).not.toThrow();
  });
});
