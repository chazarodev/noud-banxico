import type { Metadata } from 'next';
import Link from 'next/link';
import { CalculadoraProducto } from '@/components/CalculadoraProducto';
import { Fuente } from '@/components/Fuente';
import { JsonLd } from '@/components/JsonLd';
import { TarjetaNoud } from '@/components/TarjetaNoud';
import { datosInflacion } from '@/lib/banxico/graficas';
import { url } from '@/lib/sitio';

export const revalidate = 3600;
const RUTA = '/inflacion-de-tu-producto';

export const metadata: Metadata = {
  title: '¿Cuánto debería costar tu gansito? Calculadora de inflación por producto',
  description:
    'Escribe cuánto costaba un producto en otro año y cuánto cuesta hoy: calcula su inflación anual, lo que costaría si Banxico hubiera cumplido su meta de 3 % y la reduflación del empaque.',
  alternates: { canonical: url(RUTA) },
};

const FAQ: [string, string][] = [
  [
    '¿Por qué la inflación funciona como interés compuesto?',
    'Cada año los precios suben sobre lo que ya habían subido. Un producto de $5 que sube 3 % al año cuesta $5.15 al año siguiente, y el 3 % del segundo año se calcula sobre $5.15, no sobre $5. Por eso unos años con inflación alta cambian mucho el precio final.',
  ],
  [
    '¿Cuál es la meta de inflación de Banxico?',
    'Desde 2003, Banxico tiene como meta una inflación anual de 3 %, con un intervalo de variación de un punto porcentual hacia arriba o hacia abajo (de 2 % a 4 %).',
  ],
  [
    '¿Qué es la reduflación?',
    'Es cuando un producto mantiene o sube su precio, pero trae menos contenido. Si un empaque pasa de 50 a 45 gramos al mismo precio, pagas 11 % más por cada gramo aunque la etiqueta no haya cambiado.',
  ],
  [
    '¿Por qué mi producto subió más que la inflación oficial?',
    'El INPC mide el promedio de cientos de productos y servicios. Un producto en particular puede subir más o menos que ese promedio por sus propios costos: materias primas, empaque, energía o distribución.',
  ],
];

export default async function InflacionProductoPage() {
  const d = await datosInflacion();
  if (!d.indice.length) return <main className="mx-auto max-w-5xl px-4 py-10">Datos no disponibles por ahora.</main>;

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <JsonLd
        datos={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
        }}
      />

      <h1 className="text-3xl font-semibold text-text">¿Cuánto debería costar tu gansito?</h1>
      <p className="mt-2 max-w-3xl text-text-soft">
        Escribe cuánto costaba un producto que recuerdes y cuánto cuesta hoy. Te decimos cuánto subió cada año, cuánto
        costaría si la inflación se hubiera quedado en la meta de Banxico y cuánto si hubiera subido igual que la
        inflación oficial.
      </p>

      <CalculadoraProducto indice={d.indice} />
      <Fuente serieId="SP1" />

      <section className="mt-12 max-w-3xl space-y-4 text-text-soft">
        <h2 className="text-xl font-semibold text-text">La inflación es un interés compuesto en tu contra</h2>
        <p>
          Si ahorras con interés compuesto, tu dinero crece sobre lo que ya había crecido. La inflación hace lo mismo con
          los precios: cada aumento se suma al anterior. Por eso una diferencia que parece pequeña, como 6 % contra 3 % al
          año, termina duplicando el precio de un producto en dos décadas.
        </p>
        <p>La tasa anual promedio de tu producto se calcula así:</p>
        <p className="rounded-xl bg-soft px-4 py-3 font-mono text-sm text-text">
          tasa anual = (precio de hoy ÷ precio inicial)^(1 ÷ años) − 1
        </p>
        <p>
          Y el precio que tendría con la meta de Banxico, multiplicando el precio inicial por 1.03 una vez por cada año
          transcurrido.
        </p>

        <h2 className="pt-4 text-xl font-semibold text-text">Tu producto contra la inflación oficial</h2>
        <p>
          La tercera tarjeta usa el Índice Nacional de Precios al Consumidor (INPC), que mide el promedio de lo que pagamos
          por cientos de productos y servicios. Si tu producto subió más que el INPC, se encareció por sus propios costos
          además de la pérdida general del poder de compra. Puedes ver la inflación mes a mes en{' '}
          <Link href="/inflacion" className="text-brand-ink underline underline-offset-2">
            la página de inflación
          </Link>
          .
        </p>
      </section>

      {/* Sección de opinión del autor: firmada y separada de la calculadora, que es neutral. */}
      <section className="mt-12 max-w-3xl space-y-4 border-l-4 border-brand pl-5 text-text-soft">
        <h2 className="text-xl font-semibold text-text">Mi opinión: por qué pienso que la inflación es un fenómeno monetario</h2>
        <p className="text-sm">Por Alberto Cházaro Romero, contador y creador de Noud XML. Esta sección es mi opinión personal.</p>
        <p>
          Mi opinión está apoyada en la escuela austriaca de economía. A diferencia de la definición que muchas personas
          tienen, para esta escuela la inflación no es el aumento de precios per se, sino la creación de dinero; el alza
          de precios es su consecuencia.
        </p>
        <p>
          De manera sencilla: el gobierno necesita financiamiento para su gasto público, y lo obtiene de los impuestos y de
          la deuda que emite (bonos; en México, por ejemplo, los Cetes). Cuando el gasto crece, como sucede cada año y
          ningún gobierno quiere reducirlo, y los ingresos no alcanzan, hay déficit fiscal: el gobierno gasta más de lo que
          ingresa.
        </p>
        <p>
          Para cubrir ese déficit, el gobierno sube impuestos o emite más deuda. Y a un gobierno endeudado le conviene que
          las tasas de interés estén bajas, porque así paga menos intereses a quienes compraron sus bonos. Tasas más bajas
          significan crédito más barato y más dinero en circulación.
        </p>
        <p>
          En México, desde 1994 Banxico es autónomo y la Constitución prohíbe que cualquier autoridad le ordene financiar al
          gobierno. Aun así, la presión del gasto y de la deuda sobre la política monetaria existe, y por eso la disciplina
          fiscal y la monetaria van de la mano.
        </p>
        <p>
          Ahora bien, en economía las causas rara vez actúan solas: el análisis se hace <em>ceteris paribus</em>, es decir,
          suponiendo que lo demás no cambia. No basta con que aumente la cantidad de dinero; si además la producción de
          bienes y servicios se estanca o cae, hay más dinero para la misma cantidad de bienes y, por oferta y demanda, los
          precios suben. Pero ese es tema para otra publicación.
        </p>
        <p>
          Por eso, en esta calculadora pongo lo que costaría tu producto si el gobierno hubiera mantenido disciplina fiscal
          y el banco central disciplina monetaria, con la inflación dentro de su meta. A mi juicio, el incentivo para no
          hacerlo es político: el poder se obtiene con votos, y el gasto público en programas sociales, temas militares,
          inversión pública y otros rubros es una forma de conseguirlos.
        </p>
        <p>
          Otras escuelas económicas explican parte de la inflación con otros factores, como los choques de oferta de 2021
          y 2022 en cadenas de suministro, energía y alimentos. Te invito a usar la calculadora, comparar los números y
          sacar tus propias conclusiones.
        </p>
      </section>

      <TarjetaNoud
        titulo="¿Llevas las cuentas de tu negocio?"
        texto="Noud XML lee los XML de tus facturas y te muestra en qué gastas, cuánto IVA pagas y cuánto subieron tus compras mes con mes."
        campana="inflacion-producto"
        ubicacion="bajo-explicacion"
      />

      <section className="mt-12 max-w-3xl">
        <h2 className="text-xl font-semibold text-text">Preguntas frecuentes</h2>
        <div className="mt-4 divide-y divide-border">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-3">
              <summary className="cursor-pointer list-none font-medium text-text">
                {q}
                <span className="float-right text-text-soft group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-sm text-text-soft">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <p className="mt-10 text-xs text-text-soft">
        Los precios los escribe cada usuario; no son datos oficiales de ninguna marca. Los nombres de productos se usan
        solo como ejemplo. El INPC proviene de Banxico (serie SP1).
      </p>
    </main>
  );
}