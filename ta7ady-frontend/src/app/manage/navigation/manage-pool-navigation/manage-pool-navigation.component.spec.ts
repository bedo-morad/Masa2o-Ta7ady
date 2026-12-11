import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { catalogRows, page, setupCatalog } from '../../testing/manage-catalog-fixtures';

// A real tab click must reach the page and request that Pool, not merely emit.
describe('Manage Pool navigation', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('requests the clicked Pool catalog and renders its rows', async () => {
    const { fixture, httpMock } = await setupCatalog();
    const root: HTMLElement = fixture.nativeElement;
    const tab = Array.from(root.querySelectorAll('.pools button')).find((button) =>
      button.textContent?.includes('أنا مين؟'),
    ) as HTMLButtonElement;
    expect(tab).toBeTruthy();
    tab.click();
    fixture.detectChanges();
    page(httpMock, 'anameen', [catalogRows.anameen]);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.textContent).toContain('anameen fixture');
    expect(root.textContent).not.toContain('players fixture');
  });
});
