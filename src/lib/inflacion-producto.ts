// "¿Cuánto debería costar tu gansito?": inflación de un producto contra la meta de Banxico y el INPC.
// - Tasa anual compuesta del producto: (precio hoy ÷ precio inicial)^(1/años) − 1.
// - "Hubiera" con la meta: precio inicial × 1.03^años (meta de 3 % ± 1 punto, vigente desde 2003).
// - Con la inflación oficial: precio inicial × INPC más reciente ÷ INPC promedio del año inicial.
// - Reduflación (opcional): precio por gramo y precio equivalente con el tamaño original.

export type PuntoMes = { mes: string; valor: number }; // 'AAAA-MM'

export const META_BANXICO = 3;
export const ANIO_META = 2003;

const r2 = (n: number) => Math.round(n * 100) / 100;

/** INPC promedio de cada año completo o parcial disponible. */
export function inpcPorAnio(indice: PuntoMes[]): Map<number, number> {
  const suma = new Map<number, { t: number; n: number }>();
  for (const p of indice) {
    const a = Number(p.mes.slice(0, 4));
    const s = suma.get(a) ?? { t: 0, n: 0 };
    s.t += p.valor;
    s.n += 1;
    suma.set(a, s);
  }
  return new Map([...suma].map(([a, s]) => [a, s.t / s.n]));
}

export type Entrada = {
  precioInicial: number;
  precioHoy: number;
  anio: number;
  gramosInicial?: number;
  gramosHoy?: number;
};

export type Resultado = {
  anios: number;
  acumulada: number; // %
  tasaAnual: number; // %
  conMeta: number;
  conMetaAlta: number; // 4 %, límite superior del rango
  conInpc: number;
  inflacionInpcAnual: number; // %
  mesInpc: string;
  antesDeMeta: boolean;
  reduflacion: null | {
    cambioTamano: number; // %
    precioPorGramoInicial: number;
    precioPorGramoHoy: number;
    equivalenteTamanoOriginal: number;
    tasaAnualReal: number; // %
  };
  trayectoria: { anio: number; producto: number; meta: number; inpc: number | null }[];
};

export function calcular(e: Entrada, indice: PuntoMes[]): Resultado | null {
  const ultimo = indice.at(-1);
  if (!ultimo || !(e.precioInicial > 0) || !(e.precioHoy > 0)) return null;
  const anioFin = Number(ultimo.mes.slice(0, 4));
  const anios = anioFin - e.anio;
  const porAnio = inpcPorAnio(indice);
  const inpcInicio = porAnio.get(e.anio);
  if (anios < 1 || !inpcInicio) return null;

  const ratio = e.precioHoy / e.precioInicial;
  const tasa = Math.pow(ratio, 1 / anios) - 1;
  const ratioInpc = ultimo.valor / inpcInicio;

  let reduflacion: Resultado['reduflacion'] = null;
  if ((e.gramosInicial ?? 0) > 0 && (e.gramosHoy ?? 0) > 0 && e.gramosHoy !== e.gramosInicial) {
    const g0 = e.gramosInicial!;
    const g1 = e.gramosHoy!;
    const equivalente = e.precioHoy * (g0 / g1);
    reduflacion = {
      cambioTamano: r2((g1 / g0 - 1) * 100),
      precioPorGramoInicial: e.precioInicial / g0,
      precioPorGramoHoy: e.precioHoy / g1,
      equivalenteTamanoOriginal: r2(equivalente),
      tasaAnualReal: r2((Math.pow(equivalente / e.precioInicial, 1 / anios) - 1) * 100),
    };
  }

  const trayectoria = [];
  for (let a = e.anio; a <= anioFin; a++) {
    const t = a - e.anio;
    const inpcA = a === anioFin ? ultimo.valor : porAnio.get(a);
    trayectoria.push({
      anio: a,
      producto: r2(e.precioInicial * Math.pow(1 + tasa, t)),
      meta: r2(e.precioInicial * Math.pow(1 + META_BANXICO / 100, t)),
      inpc: inpcA ? r2((e.precioInicial * inpcA) / inpcInicio) : null,
    });
  }

  return {
    anios,
    acumulada: r2((ratio - 1) * 100),
    tasaAnual: r2(tasa * 100),
    conMeta: r2(e.precioInicial * Math.pow(1 + META_BANXICO / 100, anios)),
    conMetaAlta: r2(e.precioInicial * Math.pow(1.04, anios)),
    conInpc: r2(e.precioInicial * ratioInpc),
    inflacionInpcAnual: r2((Math.pow(ratioInpc, 1 / anios) - 1) * 100),
    mesInpc: ultimo.mes,
    antesDeMeta: e.anio < ANIO_META,
    reduflacion,
    trayectoria,
  };
}