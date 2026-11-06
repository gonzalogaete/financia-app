/** Instrucciones de uso de cada módulo (el botón ⓘ junto al título). */
export type HelpTopic =
  'home' | 'accounts' | 'budget' | 'movements' | 'savings' | 'contributions' | 'settings'

export interface HelpSection {
  title: string
  body: string
  example?: string
}

export interface HelpContent {
  /** Nombre del módulo: "¿Cómo funciona {name}?". */
  name: string
  sections: HelpSection[]
}

export const HELP: Record<HelpTopic, HelpContent> = {
  home: {
    name: 'Inicio',
    sections: [
      {
        title: 'Tu resumen del mes',
        body: 'Inicio junta todo en un vistazo: el dinero que tienes, cómo va tu presupuesto, tus ahorros, lo que falta aportar al hogar y tus últimos movimientos. Toca cualquier tarjeta para ver el detalle.',
      },
      {
        title: 'Los gráficos',
        body: 'La curva del saldo muestra cómo cambió tu dinero cada día del mes. La dona muestra en qué sobres se fue el gasto, cada uno con su color. Las barras comparan lo que entró (verde) con lo que salió (rojo) en los últimos 6 meses. En Créditos, las barras muestran cuánto se factura en cuotas cada uno de los próximos meses. En el presupuesto, la marca vertical indica cuánto del mes ya pasó: si la barra va más allá, vas gastando más rápido que el mes.',
      },
      {
        title: 'Personal y Hogar',
        body: 'Arriba eliges el espacio. Personal es solo tuyo: nadie más lo ve. Hogar se comparte con quienes viven contigo. Cada espacio tiene sus propias cuentas, sobres y metas.',
      },
      {
        title: 'Avisos',
        body: 'Inicio te avisa cuando pasó tu día de pago y aún no registras el sueldo, cuando tienes gastos sin sobre por clasificar y cuando quedan pagos pendientes del mes.',
      },
      {
        title: 'Registrar en segundos',
        body: 'El botón + (en el computador, "Registrar movimiento") anota un gasto, un ingreso o una transferencia. Si lo usas desde un sobre o una cuenta, ya viene elegido.',
      },
    ],
  },
  accounts: {
    name: 'Cuentas',
    sections: [
      {
        title: 'Dónde está tu dinero',
        body: 'Crea una cuenta por cada lugar donde tienes dinero: cuenta corriente, cuenta RUT, tarjeta de crédito… Al crearla pones el saldo que tiene hoy y desde ahí la app suma y resta tus movimientos.',
      },
      {
        title: 'Tres tipos',
        body: 'Débito: dinero tuyo. Crédito: va aparte de tu dinero y muestra lo que debes y el cupo que te queda; un gasto con tarjeta cuenta en tu presupuesto el día de la compra. Pagar la tarjeta ("Pagar" en su sobre de Presupuesto) es una transferencia: sale de tu dinero y baja la deuda, sin contar como gasto otra vez. Solo seguimiento: inversiones o ahorro que quieres ver, pero que no entran al presupuesto.',
        example:
          'Ejemplo: Fintual va como "solo seguimiento" y puedes ligarla a una meta en Ahorros.',
      },
      {
        title: 'Compras en cuotas',
        body: 'Al registrar un gasto con tarjeta de crédito marca "¿En cuotas?". La tarjeta debe el total desde el día de la compra, pero tu presupuesto cuenta solo la cuota de cada mes, en el mes en que se factura. En el sobre de la tarjeta (Presupuesto) ves la deuda, en qué cuota va cada compra y cuándo termina. Pon el día de facturación de la tarjeta para que la app proponga bien el mes de la primera cuota.',
        example:
          'Ejemplo: un notebook de $600.000 en 6 cuotas: la tarjeta debe $600.000 y Tecnología lleva $100.000 por mes durante 6 meses.',
      },
      {
        title: 'Dinero sin cuenta',
        body: 'No todo tiene que estar en un banco. Si registras algo "sin cuenta", queda en el dinero sin cuenta del espacio.',
      },
      {
        title: 'Si el saldo no cuadra',
        body: 'Toca la cuenta y corrige su saldo inicial. "Apartado" es la parte del saldo que marcaste para una meta de ahorro: sigue ahí, pero ya tiene destino.',
      },
    ],
  },
  budget: {
    name: 'Presupuesto',
    sections: [
      {
        title: 'Sobres',
        body: 'Un sobre es lo que decides destinar cada mes a algo. No es dinero aparte: es un límite para controlar el gasto. Cada gasto que registras en un sobre lo va llenando.',
        example: 'Ejemplo: Supermercado $250.000. Si llevas $180.000, te quedan $70.000.',
      },
      {
        title: 'Cada mes parte de nuevo',
        body: 'Lo asignado se repite cada mes; lo que sobró o lo que te pasaste no se arrastra. Si un mes es distinto, edita el sobre y marca "Cambiar solo este mes". Los montos en UF se convierten con la UF del día 1.',
      },
      {
        title: '¿Me pasé?',
        body: 'Toca un sobre para ver sus gastos y cómo te fue los últimos 6 meses. Desde ahí también lo editas o lo eliminas; si tiene gastos, eliges qué hacer con ellos. Para ordenarlos, mantén apretado un sobre y arrástralo, incluso a otro grupo; para mover un grupo entero, mantén apretado su nombre.',
      },
      {
        title: 'Pagos de una vez al mes',
        body: 'Para suscripciones, arriendo o cuentas, marca el sobre como "Se paga una vez al mes". Aparecerá "Pagar" para registrarlo en un toque y, ya pagado, dirá "Pagado".',
      },
      {
        title: 'Sobres de tarjeta',
        body: 'Cada tarjeta de crédito tiene su propio sobre en "Tarjetas", con el cupo como tope: cada compra usa cupo y cada pago lo libera. No suma al presupuesto del mes, porque tus compras ya cuentan en su sobre. Tócalo para ver sus cuotas, sus movimientos y pagarla.',
        example:
          'Ejemplo: cupo $4.000.000 y un notebook de $600.000 en cuotas: usas $600.000 y te quedan $3.400.000; al pagar $100.000 vuelven a quedar $3.500.000.',
      },
      {
        title: 'Gastos fijos del hogar',
        body: 'En el Hogar, los sobres marcados como fijos suman lo que el hogar necesita al mes. Ese total es el que se reparte en Aportes al hogar.',
      },
    ],
  },
  movements: {
    name: 'Movimientos',
    sections: [
      {
        title: 'Tres tipos',
        body: 'Gasto: sale dinero y va a un sobre. Ingreso: entra dinero, como tu sueldo. Transferencia: mueves dinero entre tus cuentas (pagar la tarjeta, mandar a Fintual); no es gasto ni ingreso.',
      },
      {
        title: 'Cuotas',
        body: 'Una compra en cuotas aparece una vez, el día que la hiciste y por el total. Cada mes con cuota, "Cuotas de este mes" muestra la que se factura, y "Salió" cuenta solo esa cuota, igual que tu presupuesto.',
      },
      {
        title: 'Descargar en Excel',
        body: '"Descargar Excel del mes" arma en tu teléfono o computador un archivo con 4 hojas: el resumen, el gasto por sobre comparado con el mes anterior, todos los movimientos y las cuotas. No pasa por ningún servidor.',
      },
      {
        title: 'Clasificar después',
        body: 'Si estás apurado, registra el gasto sin sobre: Inicio te avisa y lo clasificas cuando puedas. Si te falta el sobre, créalo en el mismo registro con "+ Nuevo sobre".',
      },
      {
        title: 'Meses anteriores',
        body: 'Cambia de mes con las flechas para revisar o registrar lo que se te olvidó. La fecha no puede ser futura.',
      },
      {
        title: 'Buscar y corregir',
        body: 'Filtra por tipo, cuenta o sobre. Toca un movimiento para cambiarlo o eliminarlo. Los aportes al hogar se anulan desde Aportes.',
      },
    ],
  },
  savings: {
    name: 'Ahorros',
    sections: [
      {
        title: 'Metas',
        body: 'Crea una meta por cada cosa para la que ahorras. El objetivo (en pesos o UF) y la fecha son opcionales: también puedes ahorrar "lo más que se pueda".',
      },
      {
        title: 'Cómo avanza',
        body: 'Si la ligas a una cuenta (por ejemplo Fintual), avanza con su saldo: Depositar y Retirar registran la transferencia desde o hacia tus cuentas, y queda en Movimientos. Una misma cuenta puede financiar varias metas: con "Repartir" decides cuánto es de cada una y cuál recibe el resto, sin contar el dinero dos veces. Si la meta no tiene cuenta, avanza con lo que apartas: el dinero sigue en tu cuenta, marcado para la meta.',
      },
      {
        title: '¿Cuándo llego?',
        body: 'Con lo que destinas al mes, la app calcula cuándo llegas y cuánto necesitas al mes para llegar a la fecha. Con 3 meses de historia, muestra también tu ritmo real.',
      },
      {
        title: 'Metas del Hogar',
        body: 'En el Hogar, cada uno aparta lo suyo y la meta muestra el total y cuánto lleva cada uno.',
      },
    ],
  },
  contributions: {
    name: 'Aportes al hogar',
    sections: [
      {
        title: 'Lo que el hogar necesita',
        body: 'Es la suma de los sobres fijos del Hogar en el mes (arriendo, gastos comunes, servicios…). Los marcas como "Gasto fijo del hogar" en el Presupuesto del Hogar.',
      },
      {
        title: 'La parte de cada uno',
        body: 'La app propone un porcentaje en proporción a los sueldos, sin mostrarlos; si a alguien le falta el sueldo, en partes iguales. Con "Cambiar mi parte" puedes fijar tu %, por ejemplo 50/50.',
      },
      {
        title: 'Aportar',
        body: 'El aporte sale de tu cuenta personal y llega a la cuenta del hogar (o al fondo común). Antes de confirmar ves cómo quedan las cuentas. En tu Presupuesto Personal queda en el sobre "Aporte al hogar".',
      },
      {
        title: 'Privacidad',
        body: 'Los demás ven cuánto aportaste, no desde qué cuenta ni tu sueldo. Solo tú puedes anular tus aportes, con la × junto a cada uno.',
      },
    ],
  },
  settings: {
    name: 'Ajustes',
    sections: [
      {
        title: 'Tu perfil',
        body: 'Cambia tu nombre y crea o cambia tu clave para entrar también con correo.',
      },
      {
        title: 'Tu sueldo',
        body: 'Es privado: nadie más lo ve. Sirve para avisarte si pasó tu día de pago sin registrarlo y para proponer el reparto de los aportes al hogar.',
      },
      {
        title: 'Tu hogar',
        body: 'Crea un hogar o únete con una invitación. Quien lo creó (dueño) invita con un enlace, quita miembros y le cambia el nombre. Cualquiera puede salir; el dueño, después de traspasar ese rol.',
      },
    ],
  },
}
