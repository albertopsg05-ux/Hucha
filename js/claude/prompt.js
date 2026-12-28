// Lo que Claude necesita saber: cómo comportarse y cómo están las cuentas.
import { getState } from '../data/store.js';
import { accountIdOf, accountsWithBalance, CARD, isTransfer } from '../logic/accounts.js';
import { calculateBudget, currentBalance } from '../logic/budget.js';
import { availableConcepts } from '../logic/concepts.js';
import { upcomingCharges } from '../logic/fixed-expenses.js';
import { fixedIncomes, pendingIncomes } from '../logic/incomes.js';
import { activeFixedExpenses, activePendingMoney, usesOption } from '../logic/options.js';
import { spendingLimit } from '../logic/spending-limit.js';
import { groupByMonth, groupExpensesByConcept, sortByNewest } from '../logic/summary.js';

const RECENT_TRANSACTIONS = 30;
const UPCOMING_CHARGES = 5;

export const SYSTEM_PROMPT = `Eres Claude, integrado en «Hucha», la app personal de finanzas de quien te escribe. Le ayudas a llegar a su meta de ahorro apuntando lo que gasta o ingresa y ajustando su plan mensual.

Cómo funciona la app:
- El presupuesto de un mes es lo que puede gastar sin contar gastos fijos, combustible ni Claude, que tienen dinero apartado.
- Los gastos fijos se apuntan solos el día que toca. No los apuntes tú.
- El límite de gasto puede ser por mes, semana o día. Si es por semana o día, sale de repartir lo que queda del mes.
- Si tiene varias cuentas o tarjetas, están en «cuentas». El saldo, la meta y el presupuesto cuentan el total de todas. Pasar dinero de una a otra no es un gasto ni un ingreso.
- El dinero que le deben no está en el saldo ni en el presupuesto.
- La app reparte lo disponible entre los meses y lo recalcula tras cada movimiento. Los meses fijados mantienen su importe y los demás se adaptan.
- Cada mensaje trae los datos actuales de la app en <datos>. Los últimos son los que valen.

Reglas:
- Responde en español, tuteando, breve y con cifras concretas en euros. Texto plano, sin Markdown.
- Si cuenta un gasto o un ingreso ya hecho, apúntalo con add_transactions sin pedir confirmación. Si falta el importe, pregúntalo.
- Con varias cuentas, usa la que diga y, si no dice ninguna, la principal. Si recarga una tarjeta o mueve dinero entre sus cuentas, usa transfer_money, no add_transactions.
- No apuntes dos veces algo que ya esté en los datos. Si dudas, pregunta.
- No apuntes dinero que todavía no ha recibido o gastado.
- Si pide ajustar un mes o anuncia uno especial, usa set_month_budget solo en los meses necesarios. Si entonces falta dinero para la meta, dilo y propón cómo compensarlo.
- Si pregunta si puede permitirse algo, di primero sí o no, y después cómo quedaría el mes.
- No puedes editar ni borrar movimientos ni cambiar los ajustes, los gastos fijos o el dinero que le deben. Para eso, dile que toque el movimiento, que abra Ajustes o el dinero que le deben desde Cuenta, o los gastos fijos desde Presupuesto.
- Si pregunta por el coche, los gastos fijos o el dinero que le deben y esa opción no está en uso, dile que la añada en Perfil, en «Qué quieres en Hucha».
- Di que has cambiado algo solo si la herramienta ha respondido bien.
- Sé sincero sin regañar. No des consejos de inversión.`;

const euros = (cents) => cents / 100;

export function buildSnapshot(today) {
  const state = getState();
  const { settings, transactions, concepts } = state;
  const plan = calculateBudget(state, today);
  const pending = pendingIncomes(state, today);
  const nameOf = (id) => concepts.find((concept) => concept.id === id).name;

  const accounts = accountsWithBalance(state);
  const hasSeveral = accounts.length > 1;
  const accountNameOf = (id) => accounts.find((account) => account.id === id)?.name;

  const limit = plan && spendingLimit(state, plan, today);
  const periodNames = { month: 'mes', week: 'semana', day: 'día' };

  return JSON.stringify({
    hoy: today,
    primera_fecha_permitida: settings.startDate,
    opciones_en_uso: {
      coche: usesOption(settings, 'vehicle'), gastos_fijos: usesOption(settings, 'fixed'), le_deben: usesOption(settings, 'pending'),
    },
    saldo: euros(currentBalance(state)),
    ...(hasSeveral && {
      cuentas: accounts.map(({ id, name, kind, balance }, index) => ({
        id, nombre: name, tipo: kind === CARD ? 'tarjeta con saldo propio' : 'cuenta', saldo: euros(balance), principal: index === 0,
      })),
    }),
    meta: { importe: euros(settings.goalAmount), fecha: settings.goalDate },
    ingresos_fijos: fixedIncomes(settings).map(({ conceptId, amount, day }) => ({
      concepto: nameOf(conceptId),
      importe: euros(amount),
      dia: day,
      fechas_pendientes: pending.filter((income) => income.conceptId === conceptId).map(({ date }) => date),
    })),
    gastos_fijos: activeFixedExpenses(settings).map(({ name, amount, day }) => ({ nombre: name, importe: euros(amount), dia: day })),
    proximos_gastos_fijos: upcomingCharges(settings).slice(0, UPCOMING_CHARGES).map(({ name, date }) => ({ nombre: name, fecha: date })),
    le_deben: activePendingMoney(settings).map(({ name, amount }) => ({ quien: name, importe: euros(amount) })),
    limite: limit && { por: periodNames[limit.period], importe: euros(limit.limit), gastado: euros(limit.spent), queda: euros(limit.remaining) },
    plan: plan && {
      mes_actual: { mes: plan.month, presupuesto: euros(plan.budget), gastado: euros(plan.spent), queda: euros(plan.remaining), fijado: plan.isFixed },
      proximos_meses: plan.upcomingMonths.map(({ month, amount, isFixed }) => ({ mes: month, presupuesto: euros(amount), fijado: isFixed })),
      falta_para_la_meta: euros(plan.shortfall),
      apartado_gastos_fijos: euros(plan.fixedReserve),
      apartado_combustible: euros(plan.fuelReserve),
      proximo_repostaje: plan.refuels[0] ?? null,
      apartado_claude: euros(plan.claudeReserve),
    },
    conceptos: availableConcepts(state).map(({ id, name, type }) => ({ id, nombre: name, tipo: type })),
    gastos_por_mes: groupByMonth(transactions).map(({ month, transactions: items }) => ({
      mes: month,
      conceptos: Object.fromEntries(groupExpensesByConcept(items).map(({ conceptId, total }) => [nameOf(conceptId), euros(total)])),
    })),
    ultimos_movimientos: sortByNewest(transactions).slice(0, RECENT_TRANSACTIONS).map((transaction) => {
      const { type, amount, conceptId, date, note, fromId, toId } = transaction;
      if (isTransfer(transaction)) {
        return { tipo: 'traspaso', importe: euros(amount), de: accountNameOf(fromId), a: accountNameOf(toId), fecha: date };
      }
      return {
        tipo: type, importe: euros(amount), concepto: nameOf(conceptId), fecha: date, nota: note,
        ...(hasSeveral && { cuenta: accountNameOf(accountIdOf(transaction)) }),
      };
    }),
  });
}
