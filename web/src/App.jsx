import { useEffect, useState } from "react";
import "./App.css";
import { supabase } from "./lib/supabase";
import { FiLogOut } from "react-icons/fi";

function App() {
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [alumno, setAlumno] = useState(null);
  const [error, setError] = useState("");
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [seccionActiva, setSeccionActiva] = useState("inicio");
  const [materiasAlumno, setMateriasAlumno] = useState([]);
  const [cargandoMaterias, setCargandoMaterias] = useState(false);
  const [materiaSeleccionada, setMateriaSeleccionada] = useState(null);
  const [mostrarDetalleAsistencia, setMostrarDetalleAsistencia] = useState(false);
  const [asistenciasDetalle, setAsistenciasDetalle] = useState([]);
  const [cargandoAsistencias, setCargandoAsistencias] = useState(false);
  const [archivosPrograma, setArchivosPrograma] = useState([]);
  const [cargandoPrograma, setCargandoPrograma] = useState(false);
  const [trabajosPracticos, setTrabajosPracticos] = useState([]);

  async function iniciarSesion(e) {
    e.preventDefault();
    setError("");

    const { data, error } = await supabase
      .from("alumno")
      .select("*")
      .eq("email_institucional", usuario)
      .eq("dni", password)
      .single();

    if (error || !data) {
      setError("Usuario o contraseña incorrectos.");
      return;
    }

    setAlumno(data);
  }

  function cerrarSesion() {
    setAlumno(null);
    setUsuario("");
    setPassword("");
    setMenuAbierto(false);
  }

  async function cargarMateriasAlumno() {
  if (!alumno) return;

  setCargandoMaterias(true);

  const { data, error } = await supabase
    .from("alumno_materia")
    .select(`
      ausencias,
      clases_asistidas,
      porcentaje_asistencia,
      estado,
      materia (
        id_materia,
        nombre_materia,
        codigo,
        docente,
        sede,
        aula,
        dia,
        horario,
        anio,
        cuatrimestre,
        clases_totales,
        horas_catedra,
        asistencia_minima
      )
    `)
    .eq("legajo", alumno.legajo);

  if (error) {
    console.error("Error al cargar materias:", error);
    setMateriasAlumno([]);
  } else {
    setMateriasAlumno(data);
  }

  setCargandoMaterias(false);
}

async function cargarDetalleAsistencia() {
  if (!materiaSeleccionada || !alumno) return;

  setCargandoAsistencias(true);

  const { data: clases, error: errorClases } = await supabase
    .from("clase_materia")
    .select("id_clase, fecha, hora_inicio, hora_fin")
    .eq("id_materia", materiaSeleccionada.materia.id_materia)
    .order("fecha", { ascending: true });

  if (errorClases) {
    console.error(errorClases);
    setCargandoAsistencias(false);
    return;
  }

  const idsClases = clases.map((clase) => clase.id_clase);

  const { data: asistencias, error: errorAsistencias } = await supabase
    .from("asistencia_clase")
    .select("id_clase, estado")
    .eq("legajo", alumno.legajo)
    .in("id_clase", idsClases);

  if (errorAsistencias) {
    console.error(errorAsistencias);
    setCargandoAsistencias(false);
    return;
  }

  const detalle = clases.map((clase) => {
    const asistencia = asistencias.find(
      (a) => a.id_clase === clase.id_clase
    );

    return {
      ...clase,
      estado: asistencia ? asistencia.estado : "Sin cargar"
    };
  });

  setAsistenciasDetalle(detalle);
  setCargandoAsistencias(false);
}

async function cargarProgramaCurso(idMateria) {
  setCargandoPrograma(true);

  const { data, error } = await supabase
    .from("programa_curso")
    .select("*")
    .eq("id_materia", idMateria);

  if (error) {
    console.error("Error al cargar programa:", error);
    setArchivosPrograma([]);
  } else {
    setArchivosPrograma(data);
  }

  setCargandoPrograma(false);
}

async function cargarTrabajosPracticos(idMateria) {
  if (!alumno) return;

  const { data: tps, error: errorTps } = await supabase
    .from("trabajo_practico")
    .select("*")
    .eq("id_materia", idMateria);

  if (errorTps) {
    console.error("Error al cargar TPs:", errorTps);
    setTrabajosPracticos([]);
    return;
  }

  const idsTps = tps.map((tp) => tp.id_tp);

  const { data: estados, error: errorEstados } = await supabase
    .from("alumno_trabajo_practico")
    .select("*")
    .eq("legajo", alumno.legajo)
    .in("id_tp", idsTps);

  if (errorEstados) {
    console.error("Error al cargar estados de TPs:", errorEstados);
    setTrabajosPracticos([]);
    return;
  }

  const resultado = tps.map((tp) => {
    const estadoAlumno = estados.find((e) => e.id_tp === tp.id_tp);

    return {
      trabajo_practico: tp,
      estado: estadoAlumno ? estadoAlumno.estado : "Pendiente",
      fecha_entregado: estadoAlumno ? estadoAlumno.fecha_entregado : null
    };
  });

  setTrabajosPracticos(resultado);
}

useEffect(() => {
  if (alumno && seccionActiva === "materias") {
    cargarMateriasAlumno();
  }
}, [alumno, seccionActiva]);

  if (!alumno) {
    return (
      <div className="login-page">
        <div className="login-card">

          <img
            src="/img/ub-logo.png"
            alt="Logo UB"
            className="ub-logo"
          />

          <h1>Connect +</h1>

          <p className="login-subtitle">
            Portal académico para alumnos
          </p>

          <form onSubmit={iniciarSesion}>
            <label>Usuario</label>
            <input
              type="email"
              placeholder="correo institucional"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
            />

            <label>Contraseña</label>
            <input
              type="password"
              placeholder="DNI"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {error && <div className="error">{error}</div>}

            <button type="submit">
              Iniciar sesión
            </button>
          </form>

        </div>
      </div>
    );
  }

  return (
    <div className="portal">

     <header className="topbar">
  <div className="topbar-brand">
    <img
      src="/img/ub-logo.png"
      alt="Logo UB"
      className="topbar-logo"
    />

    <div>
      <h1>Connect +</h1>
      <p>
  {alumno.sexo === "Femenino"
    ? "Bienvenida"
    : "Bienvenido"}{" "}
  {alumno.nombre} {alumno.apellido}
</p> 
    </div>
  </div>

      <button
  className="logout"
  onClick={cerrarSesion}
>
  <FiLogOut />
  Cerrar sesión
</button>

      </header>

      <nav className="nav-main">

  <button onClick={() => setSeccionActiva("inicio")}>Inicio</button>
  <button onClick={() => setSeccionActiva("materias")}>Mis Materias</button>
  <button onClick={() => setSeccionActiva("perfil")}>Mi Perfil</button>
  <button onClick={() => setSeccionActiva("plan")}>Mi Plan</button>
  <button onClick={() => setSeccionActiva("pagos")}>Pagos</button>
  <button onClick={() => setSeccionActiva("solicitudes")}>Solicitudes</button>
  <button onClick={() => setSeccionActiva("fechas")}>Exámenes</button>
  <button onClick={() => setSeccionActiva("informacion")}>Información</button>

</nav>

{seccionActiva !== "inicio" && (
  <section className="seccion-contenido">

    {seccionActiva === "materias" && (
      <div className="materias-page">

        <div className="materias-header">
          <div>
            <span className="ciclo">CICLO LECTIVO 2026</span>
            <h2>Mis Materias</h2>
            <p>Primer cuatrimestre · {materiasAlumno.length} materias en curso</p>
          </div>
        </div>

        {cargandoMaterias && <p>Cargando materias...</p>}

        {!cargandoMaterias && (
          <div className="materias-grid">
            {materiasAlumno.map((item) => (
              <div
                className="materia-card"
                key={item.materia.codigo}
                onClick={() => {
  setMateriaSeleccionada(item);
  setSeccionActiva("detalleMateria");
  setMostrarDetalleAsistencia(false);
  setArchivosPrograma([]);
  cargarProgramaCurso(item.materia.id_materia);
  cargarTrabajosPracticos(item.materia.id_materia);
}}
              >
                <div className="materia-card-top">
                  <span className="materia-codigo">{item.materia.codigo}</span>
                  <span className="materia-estado">{item.estado}</span>
                </div>

                <h3>{item.materia.nombre_materia}</h3>
                <p className="materia-docente">{item.materia.docente}</p>
                <p className="materia-datos">{item.materia.dia} · {item.materia.horario}</p>
                <p className="materia-datos">Sede {item.materia.sede} · Aula {item.materia.aula}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    )}

    {seccionActiva === "perfil" && <h2>Mi Perfil</h2>}
    {seccionActiva === "plan" && <h2>Mi Plan</h2>}
    {seccionActiva === "fechas" && <h2>Exámenes</h2>}
    {seccionActiva === "pagos" && <h2>Pagos</h2>}
    {seccionActiva === "solicitudes" && <h2>Solicitudes</h2>}
    {seccionActiva === "informacion" && <h2>Información</h2>}

    {seccionActiva === "detalleMateria" && materiaSeleccionada && (
      <div className="detalle-materia-page">

        <button
          className="volver-materias-btn"
          onClick={() => setSeccionActiva("materias")}
        >
          ← Mis Materias
        </button>

        <div className="detalle-header">
          <span>{materiaSeleccionada.materia.codigo}</span>
          <h2>{materiaSeleccionada.materia.nombre_materia}</h2>
          <p>👤 {materiaSeleccionada.materia.docente}</p>
          <p>🕒 {materiaSeleccionada.materia.dia} · {materiaSeleccionada.materia.horario}</p>
          <p>📍 Sede {materiaSeleccionada.materia.sede} · Aula {materiaSeleccionada.materia.aula}</p>
        </div>

        <div className="detalle-tarjetas">

          <div className="detalle-card">
            <h3>Asistencia</h3>

            <div className="asistencia-box">
              <div>
                <strong>{materiaSeleccionada.porcentaje_asistencia}%</strong>
                <span>Asistencia</span>
              </div>

              <div>
                <strong>
                  {materiaSeleccionada.clases_asistidas}/{materiaSeleccionada.materia.clases_totales}
                </strong>
                <span>Clases asistidas</span>
              </div>

              <div>
                <strong>{materiaSeleccionada.ausencias}</strong>
                <span>Ausencias</span>
              </div>
            </div>

            <div className="barra-asistencia">
              <div style={{ width: `${materiaSeleccionada.porcentaje_asistencia}%` }}></div>
            </div>

            <p className="minimo-requerido">Mínimo requerido: 75%</p>

            <button
              className="detalle-btn"
              onClick={() => {
                setMostrarDetalleAsistencia(!mostrarDetalleAsistencia);
                cargarDetalleAsistencia();
              }}
            >
              Detalle clase a clase
            </button>
          </div>

          <div className="detalle-card">
  <h3>📚 Programa del curso</h3>

  {cargandoPrograma ? (
    <p>Cargando archivos...</p>
  ) : (
    <div className="programa-lista">

      {archivosPrograma.map((archivo) => (
        <a
          key={archivo.id_programa}
          href={archivo.archivo_url}
          target="_blank"
          rel="noreferrer"
          className="archivo-item"
        >
          📄 {archivo.titulo}
        </a>
      ))}

    </div>
  )}
</div>

          <div className="detalle-card">
            <h3>Trabajos prácticos</h3>
            <p>Seguimiento de entregas.</p>

            {trabajosPracticos.map((tp, index) => (
  <div
    key={index}
    className="tp-item"
  >
    <div>
      <strong>
        {tp.trabajo_practico.titulo}
      </strong>
    </div>

    <div style={{
      display: "flex",
      gap: "10px",
      alignItems: "center"
    }}>
      <span
        className={
          tp.estado === "Entregado"
            ? "tp-entregado"
            : "tp-pendiente"
        }
      >
        {tp.estado}
      </span>

      <a
        href={tp.trabajo_practico.archivo_url}
        target="_blank"
        rel="noreferrer"
      >
        Descargar
      </a>
    </div>
  </div>
))}
          </div>

        </div>

        {mostrarDetalleAsistencia && (
          <div className="detalle-card asistencia-detalle-card">
            <h3>Detalle clase a clase</h3>

            <div className="tabla-asistencia">
              {cargandoAsistencias ? (
                <p>Cargando asistencias...</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Estado</th>
                    </tr>
                  </thead>

<p>
  Registros encontrados: {asistenciasDetalle.length}
</p>

                  <tbody>
                    {asistenciasDetalle.map((clase) => (
                      <tr key={clase.id_clase}>
                        <td>
  {new Date(clase.fecha + "T00:00:00").toLocaleDateString("es-AR")}
</td>
                        <td>
                          <span
                            className={
                              clase.estado === "Presente"
                                ? "estado-presente"
                                : clase.estado === "Ausente"
                                ? "estado-ausente"
                                : "estado-sin-cargar"
                            }
                          >
                            {clase.estado}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

      </div>
    )}

  </section>
)}

{seccionActiva === "inicio" && (

      <main className="dashboard">

        <section className="welcome-card">
          <h2>Panel principal del alumno</h2>

          <p>
            Desde este portal podés consultar tus materias,
            cuotas, exámenes, solicitudes, actividades
            extracurriculares y datos académicos.
          </p>
        </section>

      <section className="content-grid">

  <div className="calendar-card">

    <h3>Calendario académico</h3>

    <div className="calendar">

      <div>Lun</div>
      <div>Mar</div>
      <div>Mié</div>
      <div>Jue</div>
      <div>Vie</div>
      <div>Sáb</div>
      <div>Dom</div>

      {Array.from({ length: 30 }, (_, i) => (
        <span
          key={i}
          className={
            i === 0
              ? "event inicio-clases"
              : i === 4 || i === 11 || i === 18
              ? "event parcial"
              : i === 2 || i === 16
              ? "event entrega"
              : i === 7
              ? "event charla"
              : i === 21
              ? "event inscripcion-final"
              : i === 24
              ? "event final"
              : i === 27
              ? "event vacaciones"
              : ""
          }
        >
          {i + 1}
        </span>
      ))}

    </div>

  </div>

  <aside className="side-panel">

    <div className="action-card primary">
      <h3>Fichar asistencia</h3>

      <p>
        Registrá tu presente mediante QR o validación manual.
      </p>

      <button>Marcar presente</button>
    </div>

    <div className="activities-card">
      <h3>Próximas actividades</h3>

      <ul>
        <li className="actividad inicio-clases">
          <span>Inicio de clases</span>
          Comienzo del cuatrimestre - 01/06
        </li>

        <li className="actividad charla">
          <span>Charla</span>
          Inteligencia Artificial aplicada - 08/06
        </li>

        <li className="actividad parcial">
          <span>Parcial</span>
          Base de Datos I - 12/06
        </li>

        <li className="actividad entrega">
          <span>Trabajo práctico</span>
          Entrega modelo relacional - 17/06
        </li>

        <li className="actividad inscripcion-final">
          <span>Inscripción a finales</span>
          Apertura de inscripción - 22/06
        </li>

        <li className="actividad final">
          <span>Final</span>
          Mesa final Base de Datos I - 25/06
        </li>

        <li className="actividad vacaciones">
          <span>Vacaciones</span>
          Receso académico - 28/06
        </li>
      </ul>
    </div>

  </aside>

</section>
        
      </main>

    )} 

    </div>
  );
} 

export default App;