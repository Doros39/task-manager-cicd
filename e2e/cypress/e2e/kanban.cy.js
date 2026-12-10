describe('TaskFlow Kanban - Test E2E', () => {
  it('rejestruje uzytkownika, tworzy zadanie, przenosi je i weryfikuje zapis w PostgreSQL', () => {
    const timestamp = Date.now();
    const email = `e2e_${timestamp}@taskflow.pl`;
    const taskTitle = `Zadanie E2E #${timestamp}`;

    cy.intercept('PUT', '/api/tasks/*').as('moveTask');

    // 1. Wejście na stronę i przełączenie na zakładkę Rejestracja
    cy.visit('/');
    cy.contains('.auth-tabs button', 'Rejestracja').click();

    // 2. Wypełnienie formularza rejestracji (selektory po typie pola)
    cy.get('.auth-form input[type="text"]').type('Cypress Bot');
    cy.get('.auth-form input[type="email"]').type(email);
    cy.get('.auth-form input[type="password"]').type('HasloTestowe123');
    cy.get('.auth-form button[type="submit"]').click();

    // 3. Weryfikacja zalogowania na tablicę
    cy.contains('.brand-name', 'TaskFlow').should('be.visible');

    // 4. Utworzenie nowego zadania w modalu
    cy.contains('button', 'Nowe zadanie').click();
    cy.get('.modal-form input[type="text"]').type(taskTitle);
    cy.get('.modal-form textarea').type('Automatyczny test E2E uruchomiony w Jenkinsie');
    cy.get('.modal-form select').first().select('high');
    cy.get('.modal-form button[type="submit"]').click();

    // 5. Sprawdzenie czy karta pojawiła się w kolumnie "Do zrobienia"
    cy.contains('section.column', 'Do zrobienia')
      .contains(taskTitle)
      .should('be.visible');

    // 6. Przeniesienie zadania w prawo i oczekiwanie na potwierdzenie 200 z API
    cy.contains('article.task-card', taskTitle)
      .find('.card-moves button')
      .contains('→')
      .click();

    cy.wait('@moveTask').its('response.statusCode').should('eq', 200);

    cy.contains('section.column', 'W trakcie')
      .contains(taskTitle)
      .should('be.visible');

    // 7. Odświeżenie strony i weryfikacja trwałości danych w PostgreSQL
    cy.reload();
    cy.contains('section.column', 'W trakcie')
      .contains(taskTitle)
      .should('be.visible');
  });
});
