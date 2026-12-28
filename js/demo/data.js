// Datos inventados de la versión de demostración. Las fechas se calculan desde hoy, para que
// siempre haya algo que ver en el mes actual y en los anteriores.
import { MAIN_ACCOUNT_ID } from '../logic/accounts.js';
import { addDays, addMonths, dateInMonth, firstDayOf, lastDayOf, monthOf, monthsBetween } from '../logic/dates.js';

const MONTHS_OF_USE = 4;
const PAY = 10000;
const SALARY = 32000;
const OWN_CONCEPT = { id: 'demo-games', name: 'Videojuegos', type: 'expense' };

// [hace cuántos días, concepto, céntimos, nota]
const RECENT_EXPENSES = [
  [0, 'food', 320, 'Café y tostada'],
  [1, 'outings', 1850, 'Cena con amigos'],
  [2, 'transport', 240, 'Autobús'],
  [4, 'leisure', 890, 'Cine'],
  [5, 'food', 450, 'Bocadillo'],
  [7, 'clothes', 2499, 'Sudadera'],
  [9, 'studies', 380, 'Fotocopias'],
  [11, 'fuel', 5000, ''],
  [12, 'outings', 1200, 'Bolera'],
  [14, 'personal-care', 1100, 'Peluquería'],
  [16, 'food', 520, 'Merienda'],
  [19, 'outings', 1600, 'Pizza'],
  [21, 'gifts', 1500, 'Cumpleaños de Pablo'],
  [24, 'food', 410, 'Desayuno'],
  [27, OWN_CONCEPT.id, 1999, 'Oferta'],
];
// La misma lista se repite hacia atrás para llenar los meses anteriores
const CYCLE_DAYS = 28;

const CARD_ID = 'demo-card';
const PAID_WITH_CARD = ['Bocadillo', 'Cine'];

const FIXED_EXPENSES = [
  { id: 'demo-gym', name: 'Gimnasio', amount: 2500, conceptId: 'sport', day: 1, icon: 'sport', color: 'orange' },
  { id: 'demo-phone', name: 'Tarifa del móvil', amount: 1000, conceptId: 'phone', day: 28, icon: 'phone', color: 'blue' },
];

function pastExpenses(startDate, today) {
  const expenses = [];
  for (let cycle = 0; addDays(today, -cycle * CYCLE_DAYS) >= startDate; cycle += 1) {
    RECENT_EXPENSES.forEach(([daysAgo, conceptId, amount, note]) => {
      const date = addDays(today, -(daysAgo + cycle * CYCLE_DAYS));
      if (date >= startDate) expenses.push({ type: 'expense', conceptId, amount, note, date });
    });
  }
  return expenses;
}

export function buildDemoData(today) {
  const currentMonth = monthOf(today);
  const firstMonth = addMonths(currentMonth, -MONTHS_OF_USE);
  const startDate = firstDayOf(firstMonth);
  const pastMonths = monthsBetween(firstMonth, addMonths(currentMonth, -1));
  // El sueldo de este mes llega hoy y falta por apuntar, para que Inicio pregunte por él
  const salaryDay = Number(today.slice(8));

  const incomes = [
    ...[...pastMonths, currentMonth].map((month) => ({ type: 'income', conceptId: 'pay', amount: PAY, note: '', date: firstDayOf(month) })),
    ...pastMonths.map((month) => ({ type: 'income', conceptId: 'job', amount: SALARY, note: '', date: dateInMonth(month, salaryDay) })),
    { type: 'income', conceptId: 'gifts-received', amount: 3000, note: 'Abuelos', date: addDays(today, -20) },
  ];
  // Una prepago recargada hace una semana, con la que después se han pagado el cine y un bocadillo
  const recharge = { type: 'transfer', fromId: MAIN_ACCOUNT_ID, toId: CARD_ID, amount: 5000, note: '', date: addDays(today, -7) };
  const expenses = pastExpenses(startDate, today).map((expense) => (
    PAID_WITH_CARD.includes(expense.note) && expense.date > recharge.date ? { ...expense, accountId: CARD_ID } : expense
  ));
  const transactions = [...expenses, ...incomes, recharge]
    .map((transaction, index) => ({ id: `demo-${index}`, createdAt: index, ...transaction }));

  return {
    settings: {
      options: { vehicle: true, fixed: true, pending: true, accounts: true, claude: true },
      startBalance: 60000,
      startDate,
      goalAmount: 300000,
      goalDate: lastDayOf(addMonths(currentMonth, 9)),
      monthlyPay: PAY,
      payDay: 1,
      firstPayMonth: firstMonth,
      monthlySalary: SALARY,
      salaryDay,
      firstSalaryMonth: firstMonth,
      refuelCost: 5000,
      refuelEveryDays: CYCLE_DAYS,
      lastRefuelDate: '',
      claudeMonthlyCost: 150,
      monthBudgets: { [addMonths(currentMonth, 3)]: 25000 },
      limitPeriod: 'day',
      // Con el mes anterior sin apuntar se ve cómo se apuntan solos al abrir la app
      fixedExpenses: FIXED_EXPENSES.map((expense) => ({ ...expense, nextMonth: addMonths(currentMonth, -1) })),
      incomeStyles: { pay: { icon: 'pay', color: 'green' } },
      accounts: [{ id: CARD_ID, name: 'Prepago', kind: 'card', startBalance: 2690, icon: 'card', color: 'gold' }],
      pendingMoney: [
        { id: 'demo-friend', name: 'Lucía, por la cena', amount: 1450 },
        { id: 'demo-bizum', name: 'Bizum de Pablo', amount: 800 },
      ],
    },
    concepts: [OWN_CONCEPT],
    transactions,
    profile: { name: 'Marta', photo: null },
  };
}
