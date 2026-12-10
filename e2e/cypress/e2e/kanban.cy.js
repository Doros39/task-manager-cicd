describe('TaskFlow Kanban - Test E2E', () => {
  it('rejestruje uzytkownika, tworzy zadanie, przenosi je i weryfikuje zapis w PostgreSQL', () => {
    const timestamp = Date.now();
    const email = `e2e_${timestamp}@taskflow.pl`;
    const taskTitle = `Zadanie E2E #${timestamp}`;

    cy.visit('/');
    cy.contains('button', 'Rejestracja').click();

    cy.get('input[placeholder="np. Imię"]').type('Cypress Bot');
    cy.get('input[placeholder="twoj@email.pl"]').type(email);
    cy.get('input[placeholder="Minimum 6 znaków"]').type('HasloTestowe123');
    cy.contains('button', 'Utwórz konto').click();

    cy.contains('.brand-name', 'TaskFlow').should('be.visible');

    cy.contains('button', 'Nowe zadanie').click();
    cy.get('input[placeholder="np. Konfiguracja skanera Trivy"]').type(taskTitle);
    cy.get('textarea').type('Automatyczny test E2E uruchomiony w Jenkinsie');
    cy.get('select').first().select('high');
    cy.contains('button', 'Utwórz zadanie').click();

    cy.contains('section.column', 'Do zrobienia')
      .contains(taskTitle)
      .should('be.visible');

    cy.contains('article.task-card', taskTitle)
      .find('button[title="Przenieś do: W trakcie"]')
      .click();

    cy.contains('section.column', 'W trakcie')
      .contains(taskTitle)
      .should('be.visible');

    cy.reload();
    cy.contains('section.column', 'W trakcie')
      .contains(taskTitle)
      .should('be.visible');
  });
});
