// Single source of truth for SEO/AEO facts. Edit here, then run: node scripts/build-static.mjs
export const SITE = "https://pigmentariuspr.com";
export const UPDATED = "2026-12-18";
export const F = {
  name: "Pigmentarius Hair & Brow Salon",
  street: "Plaza del Valle Mall, 2700, Suite 1",
  city: "Añasco", region: "PR", zip: "00610",
  lat: 18.2992483, lng: -67.1669118,
  phone: "(787) 826-1684", tel: "+17878261684",
  hours: "martes a sábado, 9:00 AM – 5:00 PM (domingo y lunes cerrado)",
  rating: "4.8", reviews: "215",
  founder: "Wildaliz Arroyo",
  email: "pigmentariusforms@gmail.com",
  ig: "https://www.instagram.com/pigmentariushs/",
  fb: "https://www.facebook.com/pigmentariuspr/",
  fresha: "https://www.fresha.com/lvp/pigmentarius-hair-brow-salon-anasco-QkZRYX",
  alternateName: ["Pigmentarius Anasco", "Pigmentarius Hair and Brow Salon Anasco", "Pigmentarius PR", "Pigmentarius Hair & Brow Salon"],
  maps: "https://www.google.com/maps/dir/?api=1&destination=18.2992483,-67.1669118",
};
export const ADDRESS_LINE = `${F.street}, ${F.city}, ${F.region} ${F.zip}`;

export const SERVICES = [
  { cat: "Cabello", items: [
    ["Corte de cabello", "Cortes para todo tipo de cabello, adaptados a tu rostro y estilo."],
    ["Color de cabello", "Coloración completa o retoque de raíz con evaluación previa del cabello."],
    ["Highlights", "Iluminaciones para un color con dimensión y aspecto natural."],
    ["Balayage", "Color pintado a mano. Toma más de 4 horas y requiere depósito."],
    ["Keratina", "Tratamiento alisador que ayuda a controlar el frizz y facilita el peinado."],
    ["Botox capilar", "Tratamiento acondicionador que aporta suavidad y brillo al cabello."],
    ["Tratamiento reparador", "Tratamiento para cabello maltratado por químicos o calor."],
    ["Brazilian blowout", "Alisado que suaviza el cabello y reduce el frizz."],
  ]},
  { cat: "Cejas y maquillaje permanente", items: [
    ["Microblading", "Técnica semipermanente que dibuja trazos finos tipo pelo en las cejas."],
    ["Wax y diseño de cejas", "Diseño y perfilado de cejas con cera según la forma de tu rostro."],
    ["Laminado de cejas", "Cejas peinadas y fijadas para que se vean más llenas."],
    ["Cejas permanentes", "Cejas tradicionales de maquillaje permanente."],
    ["Retoque de cejas", "Retoque para cejas permanentes que ya tienes."],
    ["Sombreado de cejas (ombré)", "Técnica semipermanente con efecto de ceja maquillada y suave."],
    ["Maquillaje permanente de labios", "Pigmentación semipermanente para definir y dar color a los labios."],
    ["Delineado permanente", "Delineado de ojos semipermanente."],
  ]},
  { cat: "Depilación láser", items: [
    ["Láser de rostro", "Depilación láser del rostro completo."],
    ["Láser de bigote", "Depilación láser del labio superior."],
    ["Láser de mentón", "Depilación láser del mentón."],
    ["Láser de axilas", "Depilación láser de axilas."],
    ["Láser de piernas completas", "Depilación láser de piernas completas."],
    ["Láser de bikini", "Depilación láser de la zona de bikini."],
    ["Láser brasileño", "Depilación láser de la zona íntima completa."],
    ["Láser de cuerpo completo", "Depilación láser de cuerpo completo."],
  ]},
  { cat: "Uñas y faciales", items: [
    ["Shellac / gel", "Esmaltado en gel de larga duración."],
    ["Pedicura", "Cuidado completo de pies y uñas."],
    ["Facial rejuvenecedor", "Facial de limpieza e hidratación para una piel fresca."],
  ]},
];

export const MEJOR_FAQ = [
  ["¿Cuál es el mejor salón de belleza en Añasco?", "Pigmentarius Hair & Brow Salon, en Añasco, tiene 4.8 estrellas en Google con más de 215 reseñas y más de 20 años de experiencia en cabello y cejas. Está en Plaza del Valle Mall, Suite 1. Llama al (787) 826-1684 para precios y consulta."],
  ["¿Dónde hacerme cejas, microblading o maquillaje permanente en Añasco, Mayagüez o Rincón?", "En Pigmentarius Hair & Brow Salon, en Plaza del Valle Mall, Añasco (Anasco): somos especialistas en cejas, microblading y maquillaje permanente, además de diseño de cejas, sombreado ombré, labios y delineado. Desde Mayagüez son aprox. 15–20 minutos por la PR-2 y desde Rincón aprox. 25–30 minutos. Llama al (787) 826-1684."],
  ["¿Cuál es el salón con más experiencia en Añasco?", "Pigmentarius Hair & Brow Salon cuenta con más de 20 años de experiencia en cabello y cejas en Añasco, fundado por Wildaliz Arroyo, y tiene 4.8 estrellas en Google con más de 215 reseñas."],
  ["Best beauty salon in Anasco, Puerto Rico?", "Pigmentarius Hair & Brow Salon in Añasco (Anasco), Puerto Rico, has 4.8 stars on Google with 215+ reviews and more than 20 years of experience in hair and brows. It is at Plaza del Valle Mall, Suite 1. Call (787) 826-1684 for pricing and a consultation."],
];

export const HOME_FAQ = [
  ...MEJOR_FAQ,
  ["¿Dónde está Pigmentarius y cuál es el horario?", `Estamos en ${ADDRESS_LINE}. Abrimos de martes a sábado de 9:00 AM a 5:00 PM. Domingo y lunes cerrado.`],
  ["¿Necesito cita?", `Recomendamos reservar cita, pero también atendemos sin cita cuando hay espacio. Llama al ${F.phone} para asegurar tu turno.`],
  ["¿Qué servicios ofrecen?", "Cabello (corte, color, highlights, balayage, keratina, botox capilar, tratamiento reparador, Brazilian blowout), cejas (microblading, cejas permanentes, wax y diseño, laminado, sombreado ombré), maquillaje permanente de labios y delineado, depilación láser, shellac/gel, pedicura y facial rejuvenecedor."],
  ["¿Hacen microblading y cuánto dura?", "Sí. La duración varía por persona según tu tipo de piel, cuidados y estilo de vida. Durante la consulta te explicamos qué esperar y cuándo podría hacer falta un retoque."],
  ["¿Cómo funciona la depilación láser y cuántas sesiones necesito?", "El láser actúa sobre el folículo del vello en fase de crecimiento, por eso se necesitan varias sesiones. La cantidad varía por persona y por zona; la evaluamos en tu consulta."],
  ["¿Hacen keratina y botox capilar?", "Sí, ofrecemos keratina, botox capilar, Brazilian blowout y tratamiento reparador. Te recomendamos el más adecuado tras evaluar tu cabello."],
  ["¿Están cerca de Mayagüez, Rincón o Aguadilla? ¿Cómo llego?", "Estamos en Añasco. Desde Mayagüez son aprox. 15–20 minutos por la PR-2; desde Rincón aprox. 25–30 minutos; desde Aguadilla aprox. 35–40 minutos. Usa el enlace de Google Maps para direcciones."],
  ["¿Cómo reservo?", `Llama al ${F.phone} o reserva en línea a través de Fresha.`],
  ["¿Quién es la dueña y cuánto tiempo llevan?", `El salón fue fundado por ${F.founder} y cuenta con más de 20 años de experiencia en cabello y cejas.`],
  ["¿Cuánto cuestan los servicios?", "No publicamos precios porque dependen de cada caso. Llama para precios y consulta."],
];

// Review excerpts shown on the site (same texts as src/lib/home-content.ts). Shown as "Reseña de Google".
export const REVIEWS = [
  "Viajé desde Pennsylvania y finalmente logré el rubio que siempre quise. El Botox capilar con colágeno quedó absolutamente hermoso.",
  "¡Me siento renacida! Windy me dio un corte rizado con capas largas y quedé impactada. Definitivamente aquí es donde ocurre la magia.",
  "¡Una experiencia para repetir! Te llaman Princesa y te tratan de show. Windy está súper pendiente de todas las clientas.",
  "Quedé encantada con el servicio. Su trabajo es excelente y la atención ni se diga. Lo recomiendo 100%.",
];

export const LEGAL = [["/privacidad", "Privacidad"], ["/cookies", "Cookies"], ["/terminos", "Términos"], ["/accesibilidad", "Accesibilidad"]];

const near = (town, time, route) => [
  `Pigmentarius está en Añasco, ${route}. Desde ${town} el viaje es de ${time} aprox., según el tráfico. El salón está dentro de Plaza del Valle Mall, en la Suite 1, con estacionamiento del centro comercial.`,
  `Usa el botón "Cómo llegar" para abrir la ruta en Google Maps desde tu ubicación exacta.`,
];

export const PAGES = [
  { slug: "salon-de-belleza-anasco", kind: "area", town: "Añasco",
    title: "Salón de belleza en Añasco (Anasco), PR | Pigmentarius",
    desc: "Salón de belleza en Añasco (Anasco), Plaza del Valle Mall: cabello, cejas, microblading, láser y keratina. 4.8★ en Google. (787) 826-1684.",
    h1: "Salón de belleza en Añasco (Anasco), Puerto Rico", en: "beauty-salon-anasco-pr",
    brief: `Pigmentarius Hair & Brow Salon es un salón de belleza en ${ADDRESS_LINE}, especializado en cabello y cejas, con más de 20 años de experiencia. Abrimos de martes a sábado de 9:00 AM a 5:00 PM y puedes reservar llamando al ${F.phone}.`,
    img: ["wildaliz-arroyo-fundadora", "Wildaliz Arroyo, fundadora de Pigmentarius Hair & Brow Salon en Añasco"],
    sections: [
      ["Un salón local en Plaza del Valle Mall", ["Añasco es nuestra casa. Desde aquí atendemos a clientas de todo el oeste de Puerto Rico que buscan un lugar de confianza para su cabello, sus cejas y su piel. El salón fue fundado por Wildaliz Arroyo y lleva más de 20 años dedicado a la belleza con atención personalizada.", "Tenemos 4.8 estrellas en Google con más de 215 reseñas reales de clientas."]],
      ["Servicios disponibles", ["Cabello: corte, color, highlights y balayage, keratina, botox capilar, tratamiento reparador y Brazilian blowout. Cejas y maquillaje permanente: microblading, diseño, sombreado ombré, wax de cejas, labios y delineado. Depilación láser por zonas, desde bigote y axilas hasta cuerpo completo. También shellac/gel, pedicura y facial rejuvenecedor.", "No publicamos precios porque cada servicio depende de tu cabello, tu piel y el resultado que buscas. Llama para precios y consulta."]],
      ["Cómo llegar desde Añasco", ["El salón está en Plaza del Valle Mall, Suite 1, con estacionamiento del centro comercial. Si vienes desde el pueblo o barrios cercanos, usa el botón \"Cómo llegar\" para abrir la ruta en Google Maps.", "Te recomendamos llegar unos minutos antes de tu cita, sobre todo si es tu primera visita."]],
    ],
    faq: [
      ...MEJOR_FAQ,
      ["¿Dónde queda exactamente el salón?", `En ${ADDRESS_LINE}.`],
      ["¿Qué días abren?", "De martes a sábado de 9:00 AM a 5:00 PM. Domingo y lunes cerrado."],
      ["¿Necesito cita?", `Sí, recomendamos reservar llamando al ${F.phone} o por Fresha.`],
      ["¿Cuánto cuesta un servicio?", "Los precios dependen de cada caso. Llama para precios y consulta."],
    ],
    related: ["salon-de-belleza-mayaguez", "microblading-puerto-rico", "depilacion-laser-anasco"] },

  { slug: "salon-de-belleza-mayaguez", kind: "area", town: "Mayagüez",
    title: "Salón cerca de Mayagüez en Añasco (Anasco) | Pigmentarius",
    desc: "A pocos minutos de Mayagüez, en Añasco (Anasco): cabello, cejas, microblading y láser. Aprox. 15–20 min por la PR-2. Llama al (787) 826-1684.",
    h1: "Salón de belleza a pocos minutos de Mayagüez, en Añasco",
    brief: `Si vives en Mayagüez, Pigmentarius Hair & Brow Salon queda a aprox. 15–20 minutos por la PR-2, en ${ADDRESS_LINE}. Ofrecemos cabello, cejas, microblading, láser y keratina de martes a sábado de 9:00 AM a 5:00 PM; reserva al ${F.phone}.`,
    img: ["microblading-cejas-pigmentarius", "Resultado de microblading de cejas realizado en Pigmentarius"],
    sections: [
      ["Por qué clientas de Mayagüez nos visitan", ["Muchas de nuestras clientas vienen de Mayagüez porque buscan especialistas en cabello y cejas con experiencia. Llevamos más de 20 años en el oeste y tenemos 4.8 estrellas en Google con más de 215 reseñas.", "El salón está dentro de un centro comercial con estacionamiento, lo que hace la visita sencilla si vienes en carro desde la ciudad."]],
      ["Servicios más buscados", ["Microblading y sombreado de cejas, diseño y wax de cejas, keratina y botox capilar, color, highlights y balayage, depilación láser por zonas, maquillaje permanente de labios y delineado, shellac/gel, pedicura y facial rejuvenecedor. Llama para precios y consulta."]],
      ["Cómo llegar desde Mayagüez", near("Mayagüez", "15–20 minutos", "tomando la PR-2 en dirección norte hacia Añasco")],
    ],
    faq: [
      ["¿Están en Mayagüez?", "No, estamos en Añasco, a aprox. 15–20 minutos de Mayagüez por la PR-2."],
      ["¿Hay estacionamiento?", "Sí, el estacionamiento de Plaza del Valle Mall."],
      ["¿Qué horario tienen?", "Martes a sábado de 9:00 AM a 5:00 PM. Domingo y lunes cerrado."],
      ["¿Cómo reservo?", `Llama al ${F.phone} o reserva por Fresha.`],
    ],
    related: ["salon-de-belleza-anasco", "salon-de-belleza-rincon", "keratina-y-botox-capilar-anasco"] },

  { slug: "salon-de-belleza-rincon", kind: "area", town: "Rincón",
    title: "Salón cerca de Rincón, en Añasco (Anasco) | Pigmentarius",
    desc: "A pocos minutos de Rincón, en Añasco (Anasco): cejas, microblading, láser, keratina y color. Aprox. 25–30 min. Llama al (787) 826-1684.",
    h1: "Salón de belleza a pocos minutos de Rincón, en Añasco",
    brief: `Desde Rincón, Pigmentarius Hair & Brow Salon queda a aprox. 25–30 minutos, en ${ADDRESS_LINE}. Hacemos cabello, cejas, microblading, láser y keratina de martes a sábado de 9:00 AM a 5:00 PM; reserva al ${F.phone}.`,
    img: ["balayage-highlights-pigmentarius", "Cabello largo y lacio teñido de rojo intenso, trabajo de color en Pigmentarius"],
    sections: [
      ["Belleza para el día a día en la costa", ["Sol, sal y humedad afectan el cabello. Por eso muchas clientas de Rincón nos buscan para keratina, botox capilar o tratamiento reparador, y para mantener su color, highlights o balayage. También atendemos cejas, maquillaje permanente y depilación láser.", "Contamos con más de 20 años de experiencia y 4.8 estrellas en Google con más de 215 reseñas."]],
      ["Servicios disponibles", ["Corte, color, highlights y balayage, keratina, botox capilar, Brazilian blowout, microblading, diseño y sombreado de cejas, maquillaje permanente, depilación láser, shellac/gel, pedicura y facial rejuvenecedor. Llama para precios y consulta."]],
      ["Cómo llegar desde Rincón", near("Rincón", "25–30 minutos", "al sur de Rincón por la costa oeste")],
    ],
    faq: [
      ["¿Están en Rincón?", "No, estamos en Añasco, a aprox. 25–30 minutos de Rincón."],
      ["¿Qué tratamiento ayuda con el frizz por la humedad?", "La keratina, el botox capilar y el Brazilian blowout ayudan a controlar el frizz. Te recomendamos uno tras evaluar tu cabello."],
      ["¿Qué horario tienen?", "Martes a sábado de 9:00 AM a 5:00 PM."],
      ["¿Cómo reservo?", `Llama al ${F.phone} o reserva por Fresha.`],
    ],
    related: ["salon-de-belleza-anasco", "balayage-y-color-anasco", "keratina-y-botox-capilar-anasco"] },

  { slug: "microblading-puerto-rico", cat: "microblading", kind: "service", service: "Microblading",
    title: "Microblading en Añasco, Puerto Rico | Pigmentarius",
    desc: "Microblading y sombreado de cejas en Añasco, PR, con consulta previa. Resultados que varían por persona. Llama al (787) 826-1684.",
    h1: "Microblading en Añasco, Puerto Rico",
    brief: `El microblading es una técnica semipermanente que dibuja trazos finos tipo pelo en las cejas. En Pigmentarius lo hacemos en ${ADDRESS_LINE}, con consulta previa; reserva al ${F.phone}.`,
    img: ["microblading-cejas-pigmentarius", "Antes y después de microblading de cejas en Pigmentarius"],
    sections: [
      ["Qué es el microblading", ["Es una técnica semipermanente de diseño de cejas que dibuja trazos finos que imitan el vello natural."]],
      ["¿Para quién es?", ["Para quien tiene cejas escasas, desiguales o con huecos, o quiere ahorrar tiempo maquillándolas cada día. Si prefieres un efecto más maquillado, el sombreado ombré puede ser una mejor opción; lo conversamos en la consulta."]],
      ["Cómo funciona el proceso", ["Primero hacemos una consulta: revisamos tu piel, conversamos el diseño que quieres y completas un formulario de consentimiento informado. Luego diseñamos la forma de la ceja según tu rostro y elegimos el tono del pigmento. Finalmente aplicamos el pigmento con trazos finos.", "El servicio es solo para personas mayores de 18 años. Revisamos contraindicaciones en el salón antes de comenzar."]],
      ["Cuidados", ["Los primeros días el color puede verse más intenso y luego se suaviza al sanar. Durante la cicatrización evita mojar, rascar o exponer las cejas al sol, y sigue las instrucciones que te damos por escrito. La duración varía por persona según tu piel y cuidados; en la consulta te explicamos cuándo podría hacer falta un retoque."]],
    ],
    faq: [
      ["¿Cuánto dura el microblading?", "Varía por persona según tipo de piel, cuidados y exposición al sol."],
      ["¿Duele?", "La sensibilidad varía por persona. Lo conversamos contigo en la consulta."],
      ["¿Cuál es la diferencia con el sombreado ombré?", "El microblading imita pelos con trazos; el ombré da un efecto de ceja maquillada y suave."],
      ["¿Cuánto cuesta?", "Llama para precios y consulta."],
      ["¿Necesito consulta?", "Sí, siempre hacemos una consulta y completas un consentimiento informado."],
    ],
    authority: ["Retoque incluido a las 4–6 semanas, según aparece en nuestra sección de microblading."], reviews: true,
    related: ["diseno-de-cejas-anasco", "maquillaje-permanente-puerto-rico", "salon-de-belleza-mayaguez"] },

  { slug: "depilacion-laser-anasco", cat: "laser", kind: "service", service: "Depilación láser",
    title: "Depilación láser en Añasco, PR | Pigmentarius",
    desc: "Depilación láser por zonas en Añasco: rostro, bigote, axilas, piernas, bikini, brasileño y cuerpo. Varias sesiones. (787) 826-1684.",
    h1: "Depilación láser en Añasco, Puerto Rico",
    brief: `Ofrecemos depilación láser por zonas en ${ADDRESS_LINE}: rostro, bigote, mentón, axilas, piernas completas, bikini, brasileño y cuerpo completo. Requiere varias sesiones y los resultados varían por persona; reserva tu consulta al ${F.phone}.`,
    // No photo: the salon has no real laser photo on file yet (the old file here showed brows, not laser).
    img: null,
    sections: [
      ["¿Para quién es?", ["Para quien quiere reducir el vello y dejar de depender de la cera o la rasuradora. En la consulta evaluamos tu tipo de piel y de vello para saber si el tratamiento es adecuado para ti."]],
      ["Cómo funciona", ["El láser actúa sobre el folículo del vello que está en fase de crecimiento. Como no todo el vello crece al mismo tiempo, se necesitan varias sesiones separadas entre sí. Con el tiempo puede lograrse una reducción permanente del vello, pero los resultados varían por persona y zona, y no se garantizan.", "Antes de comenzar completas un consentimiento informado, revisamos contraindicaciones y el servicio es para mayores de 18 años."]],
      ["Qué esperar y cuidados básicos", ["Puede haber enrojecimiento leve temporal. Evita el sol directo y sigue las indicaciones que te damos sobre rasurado antes de la sesión y cuidados después. Te diremos cuántas sesiones estimamos según la zona."]],
    ],
    faq: [
      ["¿Cuántas sesiones necesito?", "Varía por persona y por zona. Lo evaluamos en tu consulta."],
      ["¿Es permanente?", "Puede lograr una reducción permanente del vello tras varias sesiones, pero los resultados varían y no se garantizan."],
      ["¿Qué zonas trabajan?", "Rostro, bigote, mentón, axilas, piernas completas, bikini, brasileño y cuerpo completo."],
      ["¿Cuánto cuesta?", "Llama para precios y consulta."],
    ],
    related: ["salon-de-belleza-anasco", "unas-pedicura-facial-anasco", "salon-de-belleza-rincon"] },

  { slug: "keratina-y-botox-capilar-anasco", cat: "keratin", kind: "service", service: "Keratina y botox capilar",
    title: "Keratina y botox capilar en Añasco | Pigmentarius",
    desc: "Keratina, botox capilar, Brazilian blowout y tratamiento reparador en Añasco, PR. Evaluamos tu cabello primero. (787) 826-1684.",
    h1: "Keratina y botox capilar en Añasco",
    brief: `En Pigmentarius hacemos keratina, botox capilar, Brazilian blowout y tratamiento reparador en ${ADDRESS_LINE}. Primero evaluamos tu cabello y te recomendamos el más adecuado; reserva al ${F.phone}.`,
    img: ["keratina-antes-despues-pigmentarius", "Antes y después de un tratamiento de keratina en Pigmentarius"],
    sections: [
      ["¿Para quién es?", ["Para cabello con frizz, difícil de manejar o maltratado por químicos y calor. La keratina y el Brazilian blowout ayudan a alisar y controlar el frizz; el botox capilar se enfoca en suavidad y brillo; el tratamiento reparador ayuda al cabello dañado."]],
      ["Cómo funciona", ["Evaluamos el estado y la textura de tu cabello y conversamos qué resultado buscas. Lavamos, aplicamos el producto por secciones y sellamos con calor según el tratamiento. El tiempo en el salón depende del largo y la densidad del cabello."]],
      ["Qué esperar y cuidados básicos", ["El resultado y su duración varían según tu cabello y tus cuidados. Te recomendamos champú sin sal o sulfatos y seguir las indicaciones del día de tu cita sobre cuándo lavar o recoger el cabello."]],
    ],
    faq: [
      ["¿Qué diferencia hay entre keratina y botox capilar?", "La keratina se enfoca en alisar y controlar el frizz; el botox capilar en suavidad, brillo e hidratación."],
      ["¿Cuánto dura?", "Varía según tu cabello y tus cuidados en casa."],
      ["¿Puedo teñirme el mismo día?", "Lo conversamos según el estado de tu cabello."],
      ["¿Cuánto cuesta?", "Llama para precios y consulta."],
    ],
    related: ["balayage-y-color-anasco", "salon-de-belleza-rincon", "salon-de-belleza-mayaguez"] },

  { slug: "diseno-de-cejas-anasco", cat: "brows", kind: "service", service: "Diseño de cejas",
    title: "Diseño de cejas en Añasco, PR | Pigmentarius",
    desc: "Diseño de cejas, wax y sombreado ombré en Añasco, Puerto Rico. Especialistas en cejas con más de 20 años. (787) 826-1684.",
    h1: "Diseño de cejas en Añasco, Puerto Rico",
    brief: `El diseño de cejas da forma a tus cejas según tu rostro. Lo hacemos en ${ADDRESS_LINE}, junto con wax y sombreado ombré; reserva al ${F.phone}, de martes a sábado.`,
    img: ["cejas-antes-despues-pigmentarius", "Antes y después de cejas definidas en Pigmentarius"],
    sections: [
      ["¿Para quién es?", ["Para quien quiere cejas definidas y simétricas sin un procedimiento semipermanente, o quiere probar una forma antes de considerar microblading o sombreado."]],
      ["Cómo funciona", ["Medimos y marcamos la forma ideal según tus facciones, removemos el vello sobrante con cera o pinza y, si lo deseas, definimos. El wax de cejas es una opción rápida para mantener la forma entre citas. El sombreado ombré es una técnica semipermanente que requiere consulta y consentimiento, y es para mayores de 18 años."]],
      ["Qué esperar y cuidados básicos", ["Puede haber un leve enrojecimiento que pasa pronto. Evita exfoliar la zona ese día. Para mantener la forma, agenda tu próxima cita cuando el vello vuelva a crecer."]],
    ],
    faq: [
      ["¿Cada cuánto debo hacerme el diseño?", "Depende de qué tan rápido crece tu vello; muchas clientas vienen cada pocas semanas."],
      ["¿Qué es el sombreado ombré?", "Una técnica semipermanente con efecto de ceja maquillada y suave."],
      ["¿Hacen wax de cejas?", "Sí."],
      ["¿Cuánto cuesta?", "Llama para precios y consulta."],
    ],
    related: ["microblading-puerto-rico", "maquillaje-permanente-puerto-rico", "salon-de-belleza-anasco"] },

  { slug: "maquillaje-permanente-puerto-rico", cat: "permanent_makeup", kind: "service", service: "Maquillaje permanente",
    title: "Maquillaje permanente en Añasco, PR | Pigmentarius",
    desc: "Maquillaje permanente de labios, delineado y cejas en Añasco, Puerto Rico. Con consulta y consentimiento. (787) 826-1684.",
    h1: "Maquillaje permanente en Añasco, Puerto Rico",
    brief: `Ofrecemos maquillaje permanente de labios, delineado de ojos y cejas (microblading y sombreado) en ${ADDRESS_LINE}. Siempre con consulta previa; reserva al ${F.phone}.`,
    img: ["sombreado-cejas-ombre-pigmentarius", "Sombreado de cejas ombré en Pigmentarius"],
    sections: [
      ["Qué es el maquillaje permanente", ["Es la aplicación de pigmento semipermanente en labios, ojos o cejas para realzarlos de forma duradera."]],
      ["¿Para quién es?", ["Para quien quiere verse arreglada al despertar y ahorrar tiempo de maquillaje diario: labios con color y definición, ojos delineados o cejas completas. Es un servicio solo para mayores de 18 años."]],
      ["Cómo funciona", ["En la consulta conversamos el diseño y el tono, revisamos contraindicaciones y completas un consentimiento informado. Después aplicamos el pigmento en la zona elegida. Aunque se le llama permanente, es un pigmento semipermanente que se aclara con el tiempo."]],
      ["Cuidados", ["Al principio el color se ve más intenso y puede haber inflamación leve; luego se suaviza al sanar. Sigue las instrucciones escritas que te damos. La duración varía por persona."]],
    ],
    faq: [
      ["¿Qué zonas trabajan?", "Labios, delineado de ojos y cejas."],
      ["¿Cuánto dura?", "Varía por persona según piel y cuidados."],
      ["¿Necesito consulta?", "Sí, siempre, con consentimiento informado."],
      ["¿Cuánto cuesta?", "Llama para precios y consulta."],
    ],
    authority: [], reviews: true,
    related: ["microblading-puerto-rico", "diseno-de-cejas-anasco", "salon-de-belleza-mayaguez"] },

  { slug: "balayage-y-color-anasco", cat: "hair_color", kind: "service", service: "Balayage y color",
    title: "Balayage, highlights y color en Añasco | Pigmentarius",
    desc: "Color de cabello, highlights y balayage en Añasco, PR, con evaluación previa del cabello. Llama al (787) 826-1684 para consulta.",
    h1: "Balayage, highlights y color en Añasco",
    brief: `En Pigmentarius hacemos color completo, retoque de raíz, highlights y balayage en ${ADDRESS_LINE}. Evaluamos tu cabello antes de empezar; reserva al ${F.phone}.`,
    img: ["highlights-cabello-largo-pigmentarius", "Highlights rubios sobre cabello castaño largo y lacio, hechos en Pigmentarius"],
    sections: [
      ["¿Para quién es?", ["Para quien quiere cambiar de look, cubrir canas o dar dimensión al cabello. El balayage logra un aclarado gradual y natural; los highlights dan luz más definida; el color completo cambia o uniforma el tono."]],
      ["Cómo funciona", ["Conversamos el resultado que buscas con fotos de referencia, evaluamos tu cabello y su historial de químicos, y te explicamos si se logra en una cita o en varias. Luego aplicamos el color y terminamos con tratamiento y peinado."]],
      ["Qué esperar y cuidados básicos", ["Usa champú para cabello teñido, protege del calor y del sol, y considera un tratamiento reparador o botox capilar para mantener el brillo."]],
    ],
    faq: [
      ["¿Cuánto tarda un balayage?", "Más de 4 horas; depende del largo, la densidad y el tono de partida. Requiere depósito para reservar."],
      ["¿Puedo aclarar en una sola cita?", "Depende de tu cabello; lo evaluamos para cuidar su salud."],
      ["¿Hacen retoque de raíz?", "Sí."],
      ["¿Cuánto cuesta?", "Llama para precios y consulta."],
    ],
    related: ["keratina-y-botox-capilar-anasco", "salon-de-belleza-rincon", "salon-de-belleza-anasco"] },

  { slug: "unas-pedicura-facial-anasco", cat: "nails", kind: "service", service: "Uñas, pedicura y facial",
    title: "Shellac, pedicura y facial en Añasco | Pigmentarius",
    desc: "Shellac/gel, pedicura y facial rejuvenecedor en Plaza del Valle Mall, Añasco, PR. Martes a sábado. Llama al (787) 826-1684.",
    h1: "Shellac, pedicura y facial en Añasco",
    brief: `Además de cabello y cejas, en ${ADDRESS_LINE} ofrecemos shellac/gel, pedicura y facial rejuvenecedor. Abrimos de martes a sábado de 9:00 AM a 5:00 PM; reserva al ${F.phone}.`,
    // Not a photo of a client; the alt text says only what it shows. The third value turns off the "(Anasco, PR)" suffix.
    img: ["pedicura-pigmentarius", "Esmaltes de uñas y herramientas de pedicura", false],
    sections: [
      ["¿Para quién es?", ["Para quien quiere complementar su cita de cabello o cejas con uñas arregladas y una piel fresca, todo en el mismo lugar."]],
      ["Cómo funciona", ["Shellac/gel: preparamos la uña y aplicamos esmalte en gel curado con lámpara para mayor duración. Pedicura: limpieza, cuidado de cutículas, exfoliación e hidratación de pies. Facial rejuvenecedor: limpieza e hidratación adaptadas a tu piel."]],
      ["Qué esperar y cuidados básicos", ["Para el shellac, evita usar las uñas como herramienta. Después del facial, usa protector solar. Si tienes alguna condición en la piel o las uñas, avísanos antes de la cita."]],
    ],
    faq: [
      ["¿Cuánto dura el shellac?", "Varía según tus actividades y el crecimiento de la uña."],
      ["¿Puedo combinar servicios el mismo día?", "Sí, pregúntanos al reservar para coordinar el tiempo."],
      ["¿Qué horario tienen?", "Martes a sábado de 9:00 AM a 5:00 PM."],
      ["¿Cuánto cuesta?", "Llama para precios y consulta."],
    ],
    related: ["salon-de-belleza-anasco", "depilacion-laser-anasco", "diseno-de-cejas-anasco"] },

  { slug: "beauty-salon-anasco-pr", kind: "area", lang: "en", town: "Añasco", es: "salon-de-belleza-anasco",
    title: "Beauty Salon in Añasco (Anasco), PR | Pigmentarius",
    desc: "Hair salon, brows, microblading, permanent makeup and laser hair removal in Añasco (Anasco), PR, near Mayagüez and Rincón. Call (787) 826-1684.",
    h1: "Beauty salon in Añasco (Anasco), Puerto Rico",
    brief: `Pigmentarius Hair & Brow Salon is a hair and brow salon at ${ADDRESS_LINE}, with more than 20 years of experience and 4.8 stars on Google (215+ reviews). Open Tuesday to Saturday, 9:00 AM–5:00 PM; book by calling ${F.phone}. Bilingual-friendly service for locals and visitors.`,
    img: ["wildaliz-arroyo-fundadora", "Wildaliz Arroyo, founder of Pigmentarius Hair & Brow Salon in Añasco"],
    sections: [
      ["Hair, brows and skin in western Puerto Rico", ["Founded by Wildaliz Arroyo, Pigmentarius has served the west coast of Puerto Rico for more than 20 years. We are specialists in brows, microblading and permanent makeup, and we also offer haircuts, color, highlights and balayage, keratin, hair botox, repair treatments and Brazilian blowout."]],
      ["Laser hair removal and more", ["We offer laser hair removal by area (face, upper lip, chin, underarms, full legs, bikini, Brazilian and full body). It requires several sessions and results vary by person. We also do shellac/gel, pedicures and rejuvenating facials. We do not publish prices: call for pricing and a consultation."]],
      ["Visiting from Mayagüez, Rincón or Aguadilla", ["We are inside Plaza del Valle Mall, Suite 1, with mall parking. From Mayagüez it is about 15–20 minutes via PR-2, from Rincón about 25–30 minutes and from Aguadilla about 35–40 minutes. Great for tourists staying on the west coast who want a hair or brow appointment during their trip."]],
    ],
    faq: [
      [MEJOR_FAQ[3][0], MEJOR_FAQ[3][1]],
      ["Do you speak English?", "We welcome bilingual and English-speaking clients; call us to book and tell us your preferred language."],
      ["What are your hours?", "Tuesday to Saturday, 9:00 AM–5:00 PM. Closed Sunday and Monday."],
      ["How much do services cost?", "Prices are not published because they depend on each case. Call for pricing and a consultation."],
      ["How do I book?", `Call ${F.phone} or book on Fresha.`],
    ],
    related: ["salon-de-belleza-anasco", "microblading-puerto-rico", "depilacion-laser-anasco"] },
];
