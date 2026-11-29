'use client';

import { useState } from 'react';

const SECCIONES_ADMIN = [
  {
    titulo: 'Entrar',
    cuerpo: (
      <p>
        Escribe tu <strong>correo</strong> y tu <strong>contraseña</strong> y pulsa <strong>Log in</strong>. La
        administración entra igual que cualquier otra cuenta: lo único que cambia es lo que ve al entrar. Si no
        recuerdas la contraseña, el enlace <strong>Forgot your password?</strong> de debajo manda un correo para
        elegir otra.
      </p>
    ),
  },

  {
    titulo: 'Inicio',
    cuando: 'Acabas de pagar algo y tienes el ticket delante.',
    cuerpo: (
      <>
        <p>
          Es la pantalla de un solo trabajo: <strong>Subir factura suelta</strong>. El botón <strong>Subir ahora</strong> abre
          la cámara en el móvil o el explorador de archivos en el ordenador.
        </p>
        <p>
          Al elegir el archivo aparecen tres campos, los tres opcionales: <strong>Concepto</strong> (&quot;gasolina, cinta
          americana...&quot;), <strong>Importe</strong> (&quot;si lo sabes&quot;) y la <strong>fecha</strong>. Rellenarlos ayuda
          pero no hace falta: la app intenta leer el importe y la fecha del propio archivo. Lo que no consiga leer se
          arregla después desde Facturas, donde esos mismos campos se pueden escribir a mano.
        </p>
        <p>
          No hay que decir a qué movimiento pertenece. La factura se guarda y la app le busca su línea: cuando
          aparece —hoy, o cuando subas el excel del banco dentro de dos meses— te la propone, en Movimientos y en
          Facturas, y tú la aceptas. Nunca se enlaza sola.
        </p>
      </>
    ),
  },

  {
    titulo: 'Movimientos',
    cuando: 'El trabajo de verdad: dejar cada movimiento explicado, para poder mandarlo a la gestoría.',
    cuerpo: (
      <>
        <p>
          Una fila por cada movimiento del banco. El objetivo es que ninguno quede sin explicar — o tiene su factura, o dice
          por qué no la lleva.
        </p>

        <h4>La barra de arriba</h4>
        <p>Son tres grupos separados por una raya vertical, y cada uno es un momento distinto:</p>
        <ul>
          <li>
            <strong>Excel del banco</strong> — el extracto. Déjalo en &quot;Detectar automáticamente&quot;: tanto el
            combinado con las tres pestañas (bbva, openbank, paypal) como el export suelto de un banco se reconocen solos
            por sus cabeceras. Si alguno no lo reconoce, dile el banco en el desplegable.
            Volver a subir el mismo excel no borra nada de lo que ya hayas resuelto: fusiona. Vale tanto el formato
            moderno (<strong>.xlsx</strong>) como el antiguo (<strong>.xls</strong>), que la app convierte sola al subirlo,
            y el <strong>.csv</strong> de PayPal.
          </li>
          <li>
            <strong>📎 Subir facturas</strong> — junto al excel del banco, para subir varias facturas de golpe (PDF o
            foto) sin salir de Movimientos. Es el mismo botón que hay en la pestaña Facturas y hace lo mismo: avisa si
            alguna ya estaba subida y, cuando una encaja con una línea, la propone en la columna Factura. Nunca la
            aplica sola. Es la forma de subir facturas desde Movimientos: las líneas ya no llevan un botón Subir cada una.
          </li>
          <li>
            <strong>Devoluciones</strong> — las que todavía no se han mandado. Van como pestaña propia en el excel del
            próximo envío.
          </li>
          <li>
            <strong>Archivos subidos</strong> — todo lo que has subido, excels del banco y CSV de LarpManager, con su fecha
            y cuánto trajo cada uno. Desde aquí se borra una subida entera si te equivocaste de archivo. Borrar un excel
            del banco se lleva sus movimientos y lo que hubieras resuelto en ellos; borrar un CSV de LarpManager
            <strong> no toca los movimientos</strong>, solo se lleva sus pagos, y se recupera volviendo a subirlo.
            El aviso antes de borrar te dice exactamente cuánto se pierde.
          </li>
          <li>
            <strong>Enviar a gestoría</strong> — el paquete final. Ver más abajo.
          </li>
        </ul>
        <p>
          A la derecha del todo, <strong>X de Y resueltos</strong> con su barra. No cuenta las líneas ignoradas ni las de
          factura futura, porque ahora mismo no dependen de nadie: mide lo que de verdad queda por hacer.
        </p>

        <h4>La barra de la tabla</h4>
        <ul>
          <li><strong>Buscar en cualquier columna</strong> — texto libre, incluidas las columnas extra que tengas activadas.</li>
          <li><strong>Fechas</strong> — desde/hasta, y &quot;Ver todo&quot; para quitarlo.</li>
          <li><strong>Solo pendientes</strong> — viene marcado. Oculta lo resuelto, lo ignorado y las facturas futuras.</li>
          <li>
            <strong>Agrupar proveedores</strong> — vuelve al agrupado normal después de haber ordenado por una columna.
            <strong> Reagrupar proveedores</strong> es otra cosa: recalcula los grupos desde cero, para después de haber
            cambiado proveedores a mano.
          </li>
          <li><strong>Columnas</strong> — enseña columnas extra que venían en el excel original y no se ven por defecto (Saldo, por ejemplo). La de LarpManager viene activada.</li>
          <li>A la derecha, <strong>N pendientes</strong> — al pulsarlo vuelve a marcar &quot;Solo pendientes&quot;.</li>
        </ul>
        <p className="muted">
          Pulsar el nombre de una columna ordena por ella (una vez ascendente, otra descendente, otra vuelve al
          agrupado). Al ordenar se pierde el agrupado por proveedor. Los bordes de las cabeceras se arrastran para
          cambiar el ancho, y los anchos se recuerdan.
        </p>

        <h4>Las nueve columnas</h4>
        <ul>
          <li><strong>Fecha</strong> y <strong>Concepto</strong> — lo que escribe el banco, tal cual. Se quedan fijas al desplazarse a lo ancho.</li>
          <li><strong>Banco</strong> — de qué extracto viene la línea.</li>
          <li><strong>Proveedor</strong> — quién cobró. <em>Es el campo que agrupa</em>: dos líneas con el mismo proveedor se juntan aunque el banco las escriba distinto y aunque sean de bancos distintos. Borrarlo desagrupa la línea y además hace que la app olvide lo que había aprendido de ahí.</li>
          <li><strong>Importe</strong> — el del movimiento.</li>
          <li><strong>Estado</strong> — ver la tabla de abajo.</li>
          <li><strong>Factura</strong> — el número de cada factura vinculada, no la palabra &quot;ver&quot;. Es el mismo nombre que lleva el archivo dentro del zip de la gestoría, y cada número abre el suyo. Las facturas se suben con <strong>📎 Subir facturas</strong>, en la barra de arriba.</li>
          <li><strong>Nota</strong> — ver más abajo, tiene su propio apartado.</li>
          <li><strong>Proyecto</strong> — a qué proyecto se imputa.</li>
        </ul>

        <h4>Qué significa cada estado</h4>
        <TablaEstados filas={[
          ['pendiente', 'Todavía no se ha hecho nada con esta línea.'],
          ['pedida', 'Ya se ha reclamado la factura, esperando a que llegue.'],
          ['factura futura', 'El proveedor no emite factura hasta que el servicio ha pasado (vuelos, coches de alquiler). No es trabajo de ahora: queda aparcada hasta que se cierre el proyecto, y aparece en su ficha.'],
          ['ignorar', 'No necesita nada. Ni factura, ni nota, ni seguimiento.'],
          ['devolución', 'Es dinero devuelto a un jugador, no un gasto con factura. Al elegirlo se abre el campo del jugador.'],
          ['resuelta', 'Terminada. Se puede volver a cambiar cuando quieras: el desplegable nunca se bloquea.'],
        ]} />
        <p className="muted">
          Ni <strong>ignorar</strong> ni <strong>factura futura</strong> cuentan como pendientes: desaparecen de &quot;Solo
          pendientes&quot; y no restan en el contador de arriba.
        </p>

        <h4>Qué es la Nota (y qué no)</h4>
        <p>
          La Nota es <strong>el texto que se escribe en el excel que se manda a la gestoría</strong>, en la fila de esa
          línea. Nada más.
        </p>
        <p>
          No es el sitio del proveedor, que tiene su columna, ni el de la factura, que tiene la suya. Durante mucho
          tiempo lo fue —cuando se hizo la Nota no existían las otras dos columnas— y por eso hay notas antiguas que son
          un nombre de proveedor o un número de factura. <strong>La app ya no escribe ahí el número de factura</strong>:
          al emparejar, la nota es el concepto que se escribió al subirla, y si no había, se queda vacía.
        </p>
        <p>
          El campo enseña siempre <em>la nota que ya está guardada</em>, para poder corregirla o borrarla, y funciona
          aunque la línea esté resuelta. Guarda con Enter y también al salir del campo. Dejarla vacía a propósito
          también se aprende: si dices que ahí no va nota, deja de proponerte una.
        </p>

        <h4>Las sugerencias</h4>
        <p>
          Todo lo que propone la app tiene la misma forma, sea del tipo que sea: una <strong>píldora de color</strong> con
          una ✕ dentro. Pulsar el texto la acepta; pulsar la ✕ la rechaza.
        </p>
        <p>
          O está la píldora o está el campo, nunca las dos cosas: mientras hay sugerencia se ve solo ella, y al
          rechazarla aparece el campo vacío como si nunca hubiera habido ninguna. A una línea ya resuelta no se le
          propone nada.
        </p>
        <div className="resumen-mini" style={{ display: 'block' }}>
          <strong>Rechazar es para siempre, y no se puede deshacer desde la app.</strong> La ✕ no vale solo para esa
          línea: vale para ese tipo de movimiento entero, y sigue valiendo después de recargar. En nota y proveedor,
          rechazar es además <em>olvidar lo aprendido</em>. La ✕ del proveedor calla todas sus fuentes de golpe, porque
          ahí significa &quot;esta línea no tiene proveedor&quot;.
        </div>
        <p className="muted">
          Las de LarpManager son la excepción: son candidatos de un pago concreto, no una regla, así que su ✕ solo dura
          hasta que recargues.
        </p>
        <h4>Combinaciones de facturas</h4>
        <p>
          En la columna <strong>Factura</strong> de una línea pendiente puede salir una sugerencia tipo
          <strong> facturas 17 + 16</strong>: son dos facturas ya subidas cuyos importes suman el de esa línea, el caso
          típico de un pago que trae dos tickets. Aceptarla adjunta las dos y deja la línea resuelta — exactamente lo
          mismo que aceptarla desde la pestaña Facturas, donde sale la explicación con los importes de cada una. Su ✕
          también es para siempre, y va por esas facturas concretas: rechazar &quot;17 + 16&quot; no rechaza otras
          combinaciones futuras. Las facturas pueden ser de proveedores distintos (por ejemplo la de Amazon y la del
          vendedor que le vende a través de Amazon). Si la suma coincide al céntimo con una línea, sale esa combinación
          aunque haya otras líneas que se parezcan; las parecidas, con su aviso de que no cuadran, solo salen cuando no
          hay nada exacto.
        </p>
        <h4>Una factura para varios movimientos</h4>
        <p>
          Al revés también pasa: una sola factura que cubre varios movimientos de un mismo grupo, como la factura de
          Bolt contra sus viajes pagados con tarjeta. Si la suma de esos movimientos pendientes coincide al céntimo con
          el total de la factura, sale en la fila gris del grupo, columna <strong>Factura</strong>, una sugerencia tipo
          <strong> factura 46 (Bolt) · 5 movimientos · 57.51€</strong>. Aceptarla enlaza la factura a todos y los deja
          resueltos; también se puede aceptar desde la pestaña Facturas, donde salen las fechas y los importes. Si hay
          más de una combinación posible no propone nada, y su ✕ también es para siempre. Esta es la única forma de
          que una factura justifique más de un movimiento.
        </p>

        <h4>Desvincular una factura</h4>
        <p>
          Si una factura quedó enlazada a la línea equivocada, hay una <strong>✕</strong> para desvincularla en dos sitios:
          en Movimientos, columna <strong>Factura</strong>, al lado de su número, y en la pestaña Facturas, columna
          <strong> Movimiento</strong>, al lado de la línea con la que está emparejada (al pasar el ratón dice
          <em>Desvincular factura</em>). Pide
          confirmación, deja la línea sin resolver y la factura se queda en la pestaña Facturas, con su archivo, y la
          app vuelve a buscarle línea. Si la factura cubre varios movimientos (el caso de Bolt), se desvinculan todos a
          la vez. Si la línea tiene dos facturas, solo se quita la que eliges y la otra sigue enlazada.
        </p>

        <h4>Los grupos</h4>
        <p>
          Las líneas del mismo proveedor se juntan bajo una fila gris, para poder resolver varias de una vez. Un grupo
          de una sola línea no lleva cabecera: es una fila normal.
        </p>
        <p>En la fila del grupo, cada campo actúa sobre todas sus líneas a la vez:</p>
        <ul>
          <li><strong>Proveedor</strong> — el nombre del grupo. Cambiarlo lo renombra entero; vaciarlo lo deshace y olvida lo aprendido.</li>
          <li><strong>Estado</strong> — solo pedida o resuelta, y solo si al grupo le queda algo pendiente.</li>
          <li><strong>Nota</strong> — siempre disponible, incluso con el grupo entero resuelto, que es cuando hace falta para corregir. Enseña la nota que comparten todas sus líneas, o vacío si cada una tiene la suya.</li>
          <li><strong>Proyecto</strong> — con la opción <strong>— (quitar)</strong> para dejarlas sin proyecto.</li>
        </ul>
        <p>
          Si hay una nota aprendida para el grupo, la píldora dice cuántas líneas cerraría de golpe
          (<em>ticket · 5 líneas</em>).
        </p>
        <p>
          <strong>Confirmar un grupo solo toca las líneas pendientes</strong> (las sin resolver y las pedidas): las que
          ya estaban resueltas conservan su nota, y las ignoradas y las de factura futura no cambian. El aviso dice
          cuántas se han confirmado de verdad. Si al grupo ya no le queda nada pendiente, escribir o borrar su nota
          corrige la de sus líneas resueltas; las ignoradas y las de factura futura siguen sin cambiar.
        </p>

        <h4>La columna de LarpManager</h4>
        <p>
          Sale de cruzar el CSV contra las líneas de ingreso. Puede decirte cuatro cosas: el nombre y el evento de quien
          pagó, <em>&quot;N coincidencias posibles&quot;</em> cuando hay varias personas que encajan,
          <em> &quot;el importe no cuadra&quot;</em>, o <em>&quot;no encontrada&quot;</em>.
        </p>
        <div className="resumen-mini" style={{ display: 'block' }}>
          <strong>&quot;El importe no cuadra&quot; no se resuelve desde aquí.</strong> Significa que el nombre sí aparece
          en el banco pero por otra cantidad — normalmente porque el dato de LarpManager está mal. La app no te lo
          propone a propósito: taparlo aquí dejaría la línea cerrada con el pago equivocado. Se arregla en LarpManager
          y se vuelve a subir el CSV.
        </div>
        <p>
          Cuando una línea ya tiene su pago, la columna enseña siempre el nombre de ese pago y aparece una <strong>✕</strong> al lado para <strong>quitar el vínculo</strong>
          si te has equivocado. El pago vuelve a la pestaña LarpManager y la línea deja de decir de quién es — pero
          <em> no cambia de estado</em>: si estaba resuelta sigue resuelta, y eso se cambia a mano en Estado. Si la nota de la
          línea es la que puso la app sola (&quot;ingreso ticket…&quot;), también se quita; si la habías cambiado, se queda.
        </p>
        <p>
          Hay una excepción: si el ingreso del banco ya estaba <strong>resuelto</strong> cuando subes el CSV, el pago
          que le corresponde se enlaza solo a esa línea, si no tenía ya otro pago. No le cambia el estado: solo pone de quién es y, si no tenía nota, le escribe &quot;ingreso ticket - proyecto&quot;. La
          <strong> ✕</strong> sirve para quitarlo si no era ese. A las líneas pendientes, en cambio, solo se les
          propone.
        </p>
        <p>
          Y si no tiene pago, hay un <strong>Vincular</strong> para ponérselo desde aquí, sin ir a la otra pestaña. Abre
          debajo de la fila la lista de pagos que todavía no tienen movimiento —nombre, evento, importe y fecha—, con los
          que llevan su nombre en el concepto o cuadran de importe arriba del todo, y un buscador porque el banco muchas
          veces no escribe el apellido (&quot;Registration fee 2 of Calum&quot;). Los pagos que ya pusiste en
          <em> ignorar</em> salen también, para que los veas, pero sin botón: primero hay que devolverlos a pendiente.
        </p>
        <p>
          Al enlazar un pago a una línea —a mano, aceptando la propuesta o sola—, si la línea no tiene nota recibe
          <strong> ingreso ticket - Proyecto</strong> (solo <em>ingreso ticket</em> si no se conoce el proyecto, que sale de
          la línea o, si no tiene, del evento del pago). Una nota que ya estuviera escrita nunca se pisa.
        </p>

        <h4>Devoluciones</h4>
        <p>
          Se marca eligiendo <strong>devolución</strong> en el Estado — está disponible en cualquier línea, no hace falta
          que el banco use esa palabra. Al elegirlo se abre en la columna Nota el campo
          <strong> Jugador en LarpManager</strong>, que se propone solo si el concepto lo deja ver, y dos botones:
          <strong> Confirmar devolución</strong> y <strong>Cancelar</strong>. Hasta que confirmes no se guarda nada.
        </p>
        <p>
          Una devolución ya marcada se lee como <em>Devolución — nombre del jugador</em>, con un <strong>✎</strong> al lado, en la columna Nota,
          para corregir el nombre. Una devolución no tiene proveedor ni factura: en esa columna verás un guion. Al marcarla, su nota pasa a ser
          <strong> devolución - nombre del jugador</strong> si no tenía otra (solo <em>devolución</em> si no hay nombre). Es la nota
          que sale en el excel de la gestoría; en pantalla sigues viendo <em>Devolución — nombre</em>.
        </p>

        <h4>Enviar a gestoría</h4>
        <p>
          Se elige una fecha <strong>Hasta</strong> y una <strong>Etiqueta</strong> (&quot;Enero-Marzo 2026&quot;), y antes de
          generar nada te dice qué va a entrar: cuántos movimientos, cuántas facturas, cuántas devoluciones y el total.
        </p>
        <p>
          Entra todo lo resuelto y todavía sin enviar hasta esa fecha, <strong>incluido lo recuperado tarde</strong> — una
          factura futura que llega dos meses después entra en el envío siguiente aunque su fecha sea anterior. Lo que ya
          se envió una vez no vuelve a salir. Eso decide qué facturas van en el paquete y qué se marca como enviado; el excel, en
          cambio, lleva todas las líneas de los extractos.
        </p>
        <p>
          Hay dos botones. <strong>Descargar archivo</strong> genera un <strong>.zip</strong> con las facturas
          numeradas y el excel, y <strong>no marca nada</strong>: se puede pulsar todas las veces que haga falta, con el
          mismo contenido. Solo <strong>Marcar como enviado</strong>, que pide confirmación, da por enviado todo lo que
          lleva: desde ahí deja de salir como pendiente y empieza a contar. Además guarda una copia de todos los
          movimientos, facturas, pagos de LarpManager y pagos a colaboradores tal como están en ese momento, para poder
          comparar con el envío siguiente.
        </p>
        <p>
          En el excel hay <strong>una sola pestaña por banco</strong> (bbva, openbank, paypal) con todas las líneas de
          todos los extractos subidos hasta la fecha que elijas (las posteriores no salen), sean del estado que sean, cada una una sola vez y por fecha, la más antigua primero. A la derecha de las
          columnas originales van todas las de Movimientos (Banco, Proveedor, Estado, Factura, Nota, Proyecto,
          LarpManager y Jugador), rellenadas en todas las líneas. La pestaña Devoluciones lleva esos mismos campos. Si algún extracto tiene las columnas en otro orden, sale en una pestaña
          aparte para no descuadrar nada; y un extracto sin ninguna línea hasta esa fecha no deja pestaña. Las facturas de colaboradores que se pagaron entran en el mismo paquete y con
          la misma numeración.
        </p>
        <p>
          Debajo, <strong>Envíos anteriores</strong> lista los que ya se marcaron. <strong>Volver a descargar</strong>{' '}
          genera otra vez el mismo archivo sin cambiar nada. <strong>Deshacer envío</strong> devuelve sus movimientos y
          facturas a pendientes (no borra nada, salvo la copia que se guardó al marcarlo) para poder prepararlo de nuevo.
        </p>
      </>
    ),
  },

  {
    titulo: 'Facturas',
    cuando: 'Para subir varias de golpe, y para arreglar las que no encontraron su línea.',
    cuerpo: (
      <>
        <p>
          Una fila por factura, venga de donde venga: de Inicio, de Movimientos o de un colaborador. El botón
          <strong>📎 Subir facturas</strong> admite varios archivos a la vez, y está aquí y en la barra de Movimientos.
        </p>

        <h4>Las columnas</h4>
        <ul>
          <li><strong>Fecha</strong>, <strong>Proveedor</strong>, <strong>Concepto</strong> e <strong>Importe</strong> — lo que la app leyó del archivo. Fecha, Concepto e Importe se pueden corregir a mano mientras la factura no esté emparejada (el importe se escribe como se escribe aquí: 2.183,18 se entiende bien); el Proveedor solo se lee.</li>
          <li><strong>Nombre</strong> — el archivo; el enlace lo abre. Un ⚠ al lado significa que hay otro archivo subido con ese mismo nombre.</li>
          <li><strong>Subida</strong> y <strong>Subido por</strong> — cuándo y quién.</li>
          <li><strong>Vincular</strong> — el botón <strong>Buscar</strong> vuelve a intentar el cruce solo de esa factura. Si no hay manera, se elige a mano en <strong>Elige movimiento...</strong> y se pulsa <strong>Vincular</strong>.</li>
          <li><strong>Motivo</strong> — por qué no está emparejada. Es la columna que dice qué hacer.</li>
          <li><strong>Movimiento</strong> — el movimiento con el que quedó emparejada, con una ✕ para desvincularla si se enlazó mal.</li>
        </ul>

        <h4>Qué te puede decir el Motivo</h4>
        <TablaEstados filas={[
          ['Emparejada', 'Tiene su movimiento. No hay nada que hacer.'],
          ['Emparejada y cuadra', 'Tiene su movimiento y los importes coinciden. No hay nada que hacer.'],
          ['Emparejada pero NO cuadra', 'Está enlazada a un movimiento cuyo importe no es el de la factura, y el texto dice cuánto falta o sobra. La app no cambia nada sola: si está mal, desvincúlala con la ✕ de la columna Movimiento.'],
          ['Factura de un colaborador', 'La paga él y se le reembolsa, así que no se le busca línea del banco.'],
          ['Varias líneas con el mismo importe', 'Hay más de una candidata y la app no elige por ti: salen los botones con fecha, importe y concepto de cada una para que elijas.'],
          ['Combinación de facturas sugerida', 'Varias facturas suman el importe de una línea (típico de un PDF con dos facturas dentro). Se propone, nunca se aplica sola.'],
          ['Posible factura de varios movimientos', 'El total de la factura coincide al céntimo con la suma de varios movimientos pendientes de un mismo grupo. Se propone, nunca se aplica sola.'],
          ['Ya cubierta por otra factura', 'Ese gasto ya tiene su justificante. No falta nada.'],
          ['Importe no coincide con ninguna línea', 'El importe está leído pero no cuadra con nada pendiente. Puede que falte subir el excel de esas fechas.'],
          ['No se reconoció ningún importe', 'No se pudo leer la cifra. Escríbela a mano en la columna Importe.'],
          ['La IA no está funcionando (...)', 'No se pudo leer la factura al subirla (cuenta sin saldo, clave sin configurar, servicio saturado). Se guarda igualmente, sin importe: escríbelo a mano en la columna Importe.'],
          ['Aún no hay movimientos con los que comparar', 'Todavía no se ha subido ningún excel del banco.'],
          ['Error al procesar el archivo', 'El archivo no se pudo abrir.'],
        ]} />

        <h4>Los botones de arriba</h4>
        <ul>
          <li>
            <strong>Buscar en cualquier columna</strong> — filtra la lista mientras escribes: busca en el proveedor, el
            concepto, el importe, el nombre del archivo, la fecha, quién la subió, el motivo y la línea del banco a la
            que está emparejada. Se combina con Solo pendientes.
          </li>
          <li>
            <strong>Los títulos de las columnas</strong> — al pulsar uno, la lista se ordena por esa columna (▲); si
            pulsas otra vez, al revés (▼); a la tercera vuelve al orden de antes. Las facturas sin dato en esa columna
            quedan siempre al final. <strong>Vincular</strong> no se ordena.
          </li>
          <li><strong>Solo pendientes</strong> — oculta las ya emparejadas.</li>
          <li><strong>Columnas</strong> — para ocultar las que no te interesen.</li>
          <li><strong>Descargar CSV</strong> — la lista de lo que queda sin resolver, para trabajarla fuera.</li>
          <li>
            <strong>Recalcular sugerencias</strong> — vuelve a buscar, para todas las facturas pendientes, con los importes
            que ya tienen guardados, qué movimiento les corresponde. No lee las facturas otra vez ni usa IA. Al subir un
            excel del banco ya se hace solo; este botón sirve cuando la app aprende una regla nueva y quieres que la
            aplique a facturas que ya estaban subidas.
          </li>
        </ul>
        <p className="muted">
          Cada factura se lee una sola vez, al subirla, con IA (importe, fecha y proveedor). Tiene un pequeño coste por
          factura, y por eso Recalcular sugerencias no vuelve a leerlas. Si no se pudo leer, el Motivo lo dice y el
          importe se escribe a mano.
        </p>
        <p>
          Abajo del todo se pueden marcar varias con la casilla y usar <strong>Borrar seleccionadas</strong>. Si alguna
          estaba emparejada, el aviso te dice cuántas y que su movimiento volverá a quedar pendiente.
        </p>
      </>
    ),
  },

  {
    titulo: 'LarpManager',
    cuando: 'Para comprobar que el dinero que LarpManager da por cobrado ha llegado de verdad al banco.',
    cuerpo: (
      <>
        <p>
          Una fila por cada pago que LarpManager da por hecho, y si su ingreso está o no en el banco. Al entrar se
          cruza otra vez, así que lo que ves es de ahora mismo.
        </p>
        <div className="resumen-mini" style={{ display: 'block' }}>
          <strong>La app propone, tú validas. Nunca cierra una línea sola.</strong> Cada pago sin movimiento enseña su
          propuesta como una píldora en la columna <strong>Movimiento</strong>: pulsas el texto y queda enlazado, pulsas
          la ✕ y se descarta. Lo hace así porque un acierto falso, cerrado en silencio, deja un ingreso dado por cobrado
          sin haberlo cobrado. La única excepción son los ingresos del banco que tú ya habías dejado resueltos: al subir
          el CSV reciben su pago solos, sin cambiarles el estado (y con la nota <em>ingreso ticket - proyecto</em> si no tenían
          ninguna), y se quita con la ✕ de su línea en Movimientos.
        </div>

        <h4>Los dos botones</h4>
        <ul>
          <li>
            <strong>Subir pagos de LarpManager</strong> — el export de pagos, en `.csv`, `.xlsx` o `.xls`. Se guarda entero,
            pero contra el banco solo se cruzan las transferencias y las filas sin método de pago, que son las que
            acaban llegando a la cuenta. Las de pasarela (Stripe, Redsys) y los apuntes internos (larpmoney,
            larpmanager, lm) se guardan pero no se cruzan: ese dinero no aparece en el banco línea a línea. Subir el mismo
            archivo dos veces no duplica nada ni deja una subida vacía en &quot;Archivos subidos&quot;.
          </li>
          <li>
            <strong>Recalcular</strong> — vuelve a cruzar sin salir y volver a entrar. Sirve sobre todo justo después
            de subir un excel del banco con líneas nuevas.
          </li>
        </ul>

        <h4>Las dos clases de propuesta</h4>
        <p>
          <strong>Firme</strong>, en índigo: mismo apellido y mismo importe. <strong>Con dudas</strong>, en ámbar: la
          app ha encontrado algo que podría ser, pero no lo tiene claro — o el banco escribe solo parte del nombre, o
          el importe no cuadra. Las dos se aceptan con el mismo clic, y por eso se distinguen a simple vista: el ámbar
          quiere decir <em>míralo antes de darle</em>. Es el único sitio de la aplicación donde hay un color que no
          sea el de acento.
        </p>
        <p>
          La <strong>✕ es para siempre</strong>: queda guardado que ese movimiento no es de esa persona y no se vuelve
          a proponer. Y como el reparto sigue buscando, al rechazar una sale la siguiente — o ese movimiento pasa a
          proponérsele a otro pago que lo estuviera esperando.
        </p>

        <h4>Qué te puede decir el &quot;Por qué&quot;</h4>
        <p className="muted">
          Es una etiqueta corta y nada más. Cuál es el movimiento y de quién es lo enseñan la columna
          <strong> Movimiento</strong> y el panel de Vincular; esta columna solo dice en qué situación está el pago.
        </p>
        <TablaEstados filas={[
          ['Ok', 'Encaja el apellido y el importe. Es la propuesta firme, la de color índigo.'],
          ['El importe no cuadra', 'El apellido sí aparece en el banco pero por otra cantidad. Normalmente el dato de LarpManager está mal: se arregla allí y se vuelve a subir. Aun así te propone el más cercano, en ámbar.'],
          ['Solo coincide parte del nombre', 'Coincide el nombre de pila pero no el apellido, porque el banco lo corta (Van den Esschert llega como "Van Den Ess"). Te propone el más cercano, en ámbar.'],
          ['No aparece en el banco', 'Ni rastro de ese nombre. O la transferencia no ha llegado, o falta subir el extracto de esas fechas. Aquí no hay nada que proponer.'],
          ['Sin movimiento libre', 'Hay movimientos por ese importe con su apellido, pero ya están dados. Tampoco hay propuesta: no queda ninguno libre.'],
          ['Emparejado', 'Ya tiene su movimiento. Estos solo salen al quitar "Solo pendientes".'],
          ['Ignorado a mano', 'Lo pusiste en "ignorar": no se espera ningún ingreso.'],
          ['Dado por bueno a mano', 'Lo pusiste en "resuelto" sin movimiento.'],
        ]} />

        <h4>El estado de cada pago</h4>
        <p>
          Igual que en Movimientos: <strong>pendiente</strong> (falta su ingreso), <strong>resuelto</strong> (lo pone
          la app al enlazarlo, y lo puedes poner tú cuando el pago es bueno pero no va a tener movimiento) e
          <strong> ignorar</strong> (de este no esperes nada: anulado, metido por error). La casilla
          <strong> Solo pendientes</strong> esconde los otros dos, y quitándola vuelven para poder deshacerlos.
        </p>
        <p className="muted">
          Poner un pago en <em>ignorar</em> es lo que antes obligaba a borrar el archivo entero y subir uno recortado.
          La fila se queda guardada, así que volver a subir el mismo export no la resucita.
        </p>

        <h4>Vincular a mano, y que aprenda</h4>
        <p>
          Cuando ninguna propuesta vale, <strong>Vincular</strong> abre un panel debajo de la fila, a todo el ancho.
          Trae dos cosas: <strong>todos los pagos de esa persona</strong> con el movimiento que le tocó a cada uno
          —incluidos los que nunca pasan por el banco, como larpmoney— y la lista de <strong>movimientos</strong> entre
          los que elegir, con el concepto entero. Primero los que llevan su nombre o su importe; detrás de
          &quot;Ver todas&quot;, el resto. No salen los marcados como Stripe, que son liquidaciones de la pasarela.
        </p>
        <p>
          El histórico está ahí porque es lo único que permite decidir: ver que tiene cuatro pagos, que tres cuadraron
          y que este falta, o que ese dinero entró por larpmoney y no va a estar nunca en el banco.
        </p>
        <div className="resumen-mini" style={{ display: 'block' }}>
          <strong>Se valida una vez y ya está.</strong> Al aceptar, la app aprende cómo llama el banco a esa persona y
          lo aplica al resto de sus pagos. El caso real: donde LarpManager pone <em>Matthias Greßer</em>, el banco
          escribe <em>Greer Matthias Rola</em> — se come la ß en vez de convertirla en ss. Aceptas uno y los demás
          encajan solos.
        </div>
        <p>
          Aprende <strong>solo las palabras pegadas a su nombre</strong> dentro del texto del movimiento, nunca el
          papeleo de alrededor. De <em>ANTON VIEJO ALONSO Registration fee 2 ticket 2027</em> se queda con
          <em> VIEJO</em>, no con <em>Registration</em> ni con <em>2027</em>. Y no aprende tratamientos (Miss, Mrs),
          ni el nombre de otro jugador, ni nombres de evento, ni referencias.
        </p>
        <p className="muted">
          Solo aprende cuando lo aceptas tú, nunca por su cuenta. Y lo aprendido no se puede ver ni borrar desde la
          aplicación: si aprende algo mal, se queda.
        </p>

        <h4>La regla que no se rompe</h4>
        <p>
          <strong>Un movimiento del banco justifica un solo pago, y un pago un solo movimiento.</strong> Cuando varios
          encajan, decide la <strong>fecha más cercana</strong> — da igual antes o después, porque el desfase entre que
          se registra el pago y el banco lo apunta va en las dos direcciones. Así dos cuotas de 150 € de la misma
          persona no se cierran las dos contra el mismo ingreso. Y tampoco se te propone nunca un movimiento que ya
          esté propuesto a otro pago.
        </p>
        <p className="muted">
          El apellido tiene que aparecer como <strong>palabra entera</strong>. Buscar trozos de texto cerraba el pago
          de <em>Alon</em> contra un ingreso de <em>Alonso</em>: el dinero de uno quedaba dado por cobrado con el
          ingreso del otro.
        </p>
      </>
    ),
  },

  {
    titulo: 'Proyectos',
    cuando: 'Al empezar un proyecto nuevo, y al ir a cerrarlo.',
    cuerpo: (
      <>
        <p>
          <strong>+ Añadir proyecto</strong> pide solo el nombre. La lista no está atada a ningún trimestre: el mismo
          proyecto se usa todo el tiempo que dure.
        </p>
        <p>Al entrar en uno se ven sus tres pendientes de cierre, cruzando todas las fechas:</p>
        <ul>
          <li><strong>Devoluciones</strong> — todo lo devuelto a jugadores de ese proyecto, con <strong>Descargar CSV</strong>.</li>
          <li><strong>Facturas futuras sin recuperar</strong> — los gastos cuya factura todavía no existe. Esta es la lista que dice si el proyecto se puede cerrar de verdad.</li>
          <li><strong>Facturas de colaboradores pendientes</strong> — las de cualquier lote del proyecto, aceptadas y todavía sin pagar, con una columna <strong>Paga</strong> que distingue las que pagó NOL de las que puso el colaborador de su bolsillo.</li>
        </ul>
        <div className="resumen-mini" style={{ display: 'block' }}>
          <strong>Cerrar proyecto</strong> lo cierra para todos sus colaboradores a la vez: dejan de poder subir o
          corregir nada de ese proyecto. No es automático — lo decides tú, mirando estas tres listas.
        </div>
      </>
    ),
  },

  {
    titulo: 'Colaboradores',
    cuando: 'Alguien del equipo va a gastar dinero de un proyecto.',
    cuerpo: (
      <>
        <p>
          <strong>+ Añadir colaborador</strong> pide nombre y correo, nada más. <strong>No se le asigna proyecto</strong>:
          lo elige él mismo cada vez que sube una factura, y su lote se crea solo la primera vez.
        </p>
        <div className="resumen-mini" style={{ display: 'block' }}>
          Si ese correo ya existe, no se manda contraseña nueva — solo se le actualizan los permisos. La invitación por
          correo sale una única vez.
        </div>
        <p>La tabla tiene una fila por persona y proyecto, y desde ella se cambia todo en caliente:</p>
        <ul>
          <li><strong>Estado</strong> — activo o inactivo.</li>
          <li><strong>Puede invitar</strong> — deja que invite a otra persona a ese mismo proyecto.</li>
          <li><strong>Sube facturas NOL</strong> — le añade en su formulario la opción de decir que <em>paga NOL</em>, no él. Sin este permiso, todo lo que suba se entiende que lo pagó de su bolsillo y se le debe.</li>
        </ul>
        <p>
          Quien todavía no ha subido nada aparece igualmente, sin proyecto. Pulsando su nombre se entra a sus
          <strong> Cuentas</strong>: cada factura suya, sus anticipos y sus pagos.
        </p>
        <p>Una factura suya entra ya <strong>aceptada</strong> — tu trabajo es comprobar que sea real y descartarla si no:</p>
        <TablaEstados filas={[
          ['aceptada', 'Como entra. Cuenta como deuda con esa persona.'],
          ['rechazada', 'Te pide el motivo antes de guardar, y el motivo se le enseña a ella.'],
          ['pagada', 'La pone el botón Pagar, no tú a mano.'],
          ['borrada', 'Pide confirmación aparte. Desaparece de sus cuentas.'],
        ]} />
        <p>
          Puedes <strong>anticiparle dinero</strong> en cualquier momento, con su importe, fecha y si es en efectivo o
          por banco. Cuando toca, marcas las facturas <strong>aceptadas</strong> que quieres pagarle y pulsas
          <strong> Pagar</strong>: pasan a pagadas de una vez, y ese pago junta esas facturas con los anticipos suyos
          que seguían sin descontar — su importe es la diferencia entre ambos. Se puede pagar varias veces en el mismo
          proyecto.
        </p>
        <div className="resumen-mini" style={{ display: 'block' }}>
          Ese pago no lo vinculas tú a mano: en <strong>Movimientos</strong>, cuando aparece la línea del banco que
          cuadra, sale como una sugerencia más — la aceptas o la descartas con la ✕, igual que cualquier otra.
        </div>
        <p>
          Cuando el proyecto termina, lo <strong>cierras</strong> desde la pestaña Proyectos: se cierra para todos sus
          colaboradores a la vez, y ya no pueden subir ni corregir nada de ese proyecto.
        </p>
        <div className="resumen-mini" style={{ display: 'block' }}>
          Las facturas de colaborador que se pagaron <strong>sí llegan a la gestoría</strong>, dentro del mismo zip y con
          la misma numeración que las demás, en cuanto su pago queda conciliado con su línea del banco.
        </div>
      </>
    ),
  },
];

const SECCIONES_COLABORADORES = [
  {
    titulo: 'Signing in',
    cuerpo: (
      <p>
        Use your email address and the password you chose when you accepted the invitation. If you have forgotten it,
        use <strong>Forgot your password?</strong> on the sign-in screen.
      </p>
    ),
  },

  {
    titulo: 'Details for the invoice',
    cuando: 'Read this before you buy anything.',
    cuerpo: (
      <>
        <p>
          Whenever you ask a supplier for an invoice, it has to be made out to the association, never to you. Without
          that we cannot pay you back — it is a legal requirement, not a preference.
        </p>
        <div className="resumen-mini" style={{ display: 'block' }}>
          <strong>NotOnlyLarp</strong><br />
          G87705794<br />
          Josué Lillo 10, 1º B<br />
          28053 Madrid, Spain
        </div>
        <p className="muted">
          These details are also shown at the top of your screen, so you can read them out at the till.
        </p>
      </>
    ),
  },

  {
    titulo: 'Uploading an invoice',
    cuerpo: (
      <>
        <p>
          Use <strong>Upload invoice</strong>. On a phone this opens the camera, so you can photograph a receipt on the
          spot instead of keeping it in your pocket.
        </p>
        <p>You can choose several files at once. Then fill in:</p>
        <ul>
          <li><strong>Description</strong> — what it was for (&quot;petrol&quot;, &quot;gaffer tape&quot;).</li>
          <li><strong>Choose project...</strong> — which project it belongs to. This is how the money gets counted in the right place.</li>
        </ul>
        <p>
          The amount, the supplier and the date are read from the invoice itself, so you do not type them. If
          something was read wrong, correct it afterwards in the table under <strong>Accounts</strong>. If a file was
          already uploaded, you are told so and it is not added twice.
        </p>
        <p>
          You are not assigned to a project in advance: you pick one every time you upload. The first time you upload
          something for a project, it appears from then on under <strong>Your projects</strong>.
        </p>
        <p className="muted">
          If administration has given you the NOL permission, you will also see a choice between <strong>I pay</strong> and
          <strong> NOL pays</strong>. Leave it on &quot;I pay&quot; for anything you paid yourself — that is what tells the
          system you are owed the money. Only use &quot;NOL pays&quot; for something paid directly by the association.
        </p>
      </>
    ),
  },

  {
    titulo: 'Your projects',
    cuerpo: (
      <p>
        Each project you have uploaded to, with the total you have uploaded for it. Selecting one opens that project:
        the title changes to its name, and your invoices and payments for it appear below. <strong>Switch project</strong>
        in the top right takes you back out.
      </p>
    ),
  },

  {
    titulo: 'Accounts',
    cuando: 'Where you check what you are still owed.',
    cuerpo: (
      <>
        <p>Every invoice you have uploaded for that project starts <strong>accepted</strong> — administration checks it is real and rejects it if not:</p>
        <TablaEstados filas={[
          ['Accepted', 'Checked and correct. The money is owed to you.'],
          ['Rejected', 'Something is wrong. The reason is shown next to the invoice.'],
          ['Paid', 'Included in a payment to you.'],
        ]} />
        <p>
          While an invoice is <strong>accepted</strong> and the project is still open, you can <strong>Edit</strong> its
          description, date and amount, or <strong>Remove</strong> it. Once it is paid, or the project is closed, it can
          no longer be changed.
        </p>
        <p>
          You can also be given an <strong>advance</strong>, before any invoice — administration adds it with its date
          and whether it was cash or bank. When they pay you, that payment is the difference between your accepted
          invoices and any advances still outstanding, so an advance and the rest of what you are owed can arrive as
          separate bank transfers.
        </p>
        <p className="muted">
          A rejected invoice is usually a receipt rather than a proper invoice, or one made out to your name instead of
          the association&apos;s. Ask the supplier for a corrected one and upload it again.
        </p>
        <p className="muted">
          Once the project is closed, your invoices and payments stay visible here, but you can no longer upload,
          correct or remove anything for it.
        </p>
      </>
    ),
  },

  {
    titulo: 'Inviting someone else',
    cuando: 'Only if administration has given you permission for this project.',
    cuerpo: (
      <p>
        <strong>Invite</strong> with their name and email. They get an email to choose their own password, and they join
        the same project you are in.
      </p>
    ),
  },
];

function TablaEstados({ filas }) {
  return (
    <div className="tabla-estados-ayuda">
      {filas.map(([nombre, texto]) => (
        <div key={nombre} className="tabla-estados-ayuda-fila">
          <strong>{nombre}</strong>
          <span className="muted">{texto}</span>
        </div>
      ))}
    </div>
  );
}

function Secciones({ secciones }) {
  return (
    <>
      {secciones.map(s => (
        <section key={s.titulo} className="seccion-ayuda">
          <h3>{s.titulo}</h3>
          {s.cuando && <p className="muted" style={{ marginTop: -4 }}>{s.cuando}</p>}
          {s.cuerpo}
        </section>
      ))}
    </>
  );
}

export default function Ayuda({ soloColaboradores = false }) {
  const [version, setVersion] = useState('admin');

  if (soloColaboradores) {
    return <Secciones secciones={SECCIONES_COLABORADORES} />;
  }

  return (
    <div>
      <div className="interruptor-ayuda">
        <button type="button" className={version === 'admin' ? 'activa' : ''} onClick={() => setVersion('admin')}>Administración</button>
        <button type="button" className={version === 'colaboradores' ? 'activa' : ''} onClick={() => setVersion('colaboradores')}>Colaboradores</button>
      </div>

      <Secciones secciones={version === 'admin' ? SECCIONES_ADMIN : SECCIONES_COLABORADORES} />
    </div>
  );
}
