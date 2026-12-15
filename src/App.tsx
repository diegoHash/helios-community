import { useEffect, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  Link,
  NavLink,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  FileCheck2,
  FileClock,
  History,
  Home,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Upload,
  UserCheck,
  Users,
  Vote,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api, endSession, loginSession, refreshSession, sharedSession } from "./api";
import "./App.css";

type Role = "OWNER" | "ADMIN";
type User = {
  firstName: string;
  lastName: string;
  role: Role;
  status?: "PENDING" | "APPROVED" | "REJECTED" | "DISABLED";
  properties: { id: string; code: string }[];
};
const ownerUser: User = {
  firstName: "Valentina",
  lastName: "Mendoza",
  role: "OWNER",
  properties: [
    { id: "p1", code: "A-1204" },
    { id: "p2", code: "C-0502" },
  ],
};
const adminUser: User = {
  firstName: "Andrea",
  lastName: "Salazar",
  role: "ADMIN",
  properties: [],
};

const consultations = [
  {
    id: "CC-2026-004",
    title: "RenovaciÃ³n del Ã¡rea de piscina",
    description:
      "Consulta para definir la propuesta de renovaciÃ³n y adecuaciÃ³n de las Ã¡reas comunes de piscina.",
    status: "Abierta",
    starts: "12 Jul 2026",
    ends: "18 Jul 2026",
    time: "2 dÃ­as, 8 horas",
    progress: 64,
    mode: "Por inmueble",
  },
  {
    id: "CC-2026-003",
    title: "Nuevo sistema de acceso vehicular",
    description:
      "SelecciÃ³n del sistema de control de acceso para residentes y visitantes.",
    status: "Abierta",
    starts: "10 Jul 2026",
    ends: "20 Jul 2026",
    time: "4 dÃ­as, 8 horas",
    progress: 41,
    mode: "Por alÃ­cuota",
  },
  {
    id: "CC-2026-002",
    title: "Horario de uso del salÃ³n de fiestas",
    description: "RevisiÃ³n de horarios y normas de convivencia.",
    status: "Programada",
    starts: "22 Jul 2026",
    ends: "27 Jul 2026",
    time: "Inicia en 7 dÃ­as",
    progress: 0,
    mode: "Por inmueble",
  },
];

export default function App() {
  const [user, setUser] = useState<User | null>(() =>
    import.meta.env.DEV && sessionStorage.getItem("helios_demo") === "admin"
      ? adminUser
      : import.meta.env.DEV && sessionStorage.getItem("helios_demo") === "owner"
        ? ownerUser
        : null,
  );
  const [booting, setBooting] = useState(!user);
  useEffect(() => {
    let active = true;
    // Remove tokens left by older versions.
    sessionStorage.removeItem("helios_token");
    localStorage.removeItem("helios_token");
    if (!import.meta.env.DEV) sessionStorage.removeItem("helios_demo");
    if (import.meta.env.DEV && sessionStorage.getItem("helios_demo")) return;
    refreshSession()
      .then((data) => { if (active) setUser(data.user as User); })
      .catch(() => {})
      .finally(() => { if (active) setBooting(false); });
    return () => { active = false; };
  }, []);
  if (booting)
    return (
      <div className="app-loading">
        <Logo />
        <span>Preparando tu comunidadâ€¦</span>
      </div>
    );
  if (!user)
    return (
      <Routes>
        <Route path="*" element={<Auth onAuth={setUser} />} />
      </Routes>
    );
  const logout = async () => {
    try { await endSession(); }
    catch { window.alert("No se pudo cerrar la sesión en el servidor. Reintenta."); return; }
    sessionStorage.removeItem("helios_demo");
    sessionStorage.removeItem("helios_token");
    setUser(null);
  };
  if (user.status === "PENDING") return <PendingProfile onLogout={logout} />;
  return <Shell user={user} onLogout={logout} />;
}

function PendingProfile({ onLogout }: { onLogout: () => Promise<void> }) {
  const [idPhoto, setIdPhoto] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!idPhoto || !selfie) return;
    setBusy(true);
    setMessage("");
    try {
      for (const [type, file] of [["ID_FRONT", idPhoto], ["SELFIE", selfie]] as const) {
        const signed = await api<{ objectKey: string; uploadUrl: string }>("/uploads/presign", {
          method: "POST",
          body: JSON.stringify({ kind: type, mimeType: file.type, sizeBytes: file.size }),
        });
        const upload = await fetch(signed.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": file.type, "x-amz-server-side-encryption": "AES256" },
          body: file,
        });
        if (!upload.ok) throw new Error("No fue posible cargar la imagen.");
        await api("/kyc/documents", {
          method: "POST",
          body: JSON.stringify({ type, objectKey: signed.objectKey, mimeType: file.type, sizeBytes: file.size }),
        });
      }
      setMessage("Documentos enviados. Tu comunidad revisará la solicitud.");
      setIdPhoto(null);
      setSelfie(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No fue posible enviar los documentos.");
    } finally {
      setBusy(false);
    }
  }
  return <main className="auth-page"><section className="auth-form-wrap">
    <div className="auth-card">
      <h2>Tu perfil está pendiente</h2>
      <p>Envía tu identificación y una selfie para que tu comunidad revise tu acceso.</p>
      <form className="stack" onSubmit={submit}>
        <label>Identificación<input type="file" accept="image/*" required onChange={e => setIdPhoto(e.target.files?.[0] ?? null)} /></label>
        <label>Selfie<input type="file" accept="image/*" required onChange={e => setSelfie(e.target.files?.[0] ?? null)} /></label>
        <button className="btn primary" disabled={busy || !idPhoto || !selfie}>Enviar documentos</button>
      </form>
      {message && <p role="status">{message}</p>}
      <button className="link-button" onClick={() => void onLogout()}>Cerrar sesión</button>
    </div>
  </section></main>;
}

function Auth({ onAuth }: { onAuth: (u: User) => void }) {
  const [register, setRegister] = useState(false);
  return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="brand brand-light">
          <Logo />{" "}
          <span>
            HELIOS <b>COMMUNITY</b>
          </span>
        </div>
        <div className="auth-quote">
          <span className="eyebrow light">NUESTRA COMUNIDAD</span>
          <h1>
            Tu voz construye
            <br />
            el lugar que compartimos.
          </h1>
          <p>
            Una plataforma transparente y segura para participar en las
            decisiones de tu comunidad.
          </p>
        </div>
        <div className="visual-orb orb-one" />
        <div className="visual-orb orb-two" />
        <p className="copyright">Â© 2026 Helios Community</p>
      </section>
      <section className="auth-form-wrap">
        {register ? (
          <Register onBack={() => setRegister(false)} />
        ) : (
          <Login onAuth={onAuth} onRegister={() => setRegister(true)} />
        )}
      </section>
    </main>
  );
}

function Login({
  onAuth,
  onRegister,
}: {
  onAuth: (u: User) => void;
  onRegister: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await loginSession(email, password);
      onAuth(data.user as User);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  const demo = (role: Role) => {
    sessionStorage.setItem("helios_demo", role.toLowerCase());
    onAuth(role === "ADMIN" ? adminUser : ownerUser);
  };
  return (
    <div className="auth-card">
      <div className="mobile-brand">
        <Logo /> Helios Community
      </div>
      <span className="eyebrow">BIENVENIDO DE NUEVO</span>
      <h2>Inicia sesiÃ³n</h2>
      <p className="muted">Accede a tu espacio de participaciÃ³n comunitaria.</p>
      <form onSubmit={submit} className="stack">
        <label>
          Correo electrÃ³nico
          <input
            type="email"
            placeholder="tu@correo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label>
          ContraseÃ±a
          <input
            type="password"
            placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="btn primary full" disabled={loading}>
          {loading ? "Ingresandoâ€¦" : "Ingresar"} <ChevronRight size={18} />
        </button>
      </form>
      <button className="link-button forgot">Â¿Olvidaste tu contraseÃ±a?</button>
      {import.meta.env.DEV && <>
        <div className="separator"><span>Vista de demostraciÃ³n</span></div>
        <div className="demo-buttons">
          <button className="btn secondary" onClick={() => demo("OWNER")}>Propietario</button>
          <button className="btn secondary" onClick={() => demo("ADMIN")}>Administrador</button>
        </div>
      </>}
      {sharedSession
        ? <p className="auth-switch">Solicita tu acceso al administrador de tu comunidad.</p>
        : <p className="auth-switch">
            Â¿AÃºn no tienes una cuenta?{" "}
            <button className="link-button" onClick={onRegister}>Solicitar registro</button>
          </p>}
    </div>
  );
}

function Register({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState(1);
  const [properties, setProperties] = useState([""]);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    idNumber: "",
    email: "",
    password: "",
  });
  const [idPhoto, setIdPhoto] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const field = (name: keyof typeof form) => ({
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm({ ...form, [name]: e.target.value }),
  });
  async function submit() {
    if (!idPhoto || !selfie)
      return setError("Debes cargar la cÃ©dula y el selfie.");
    setLoading(true);
    setError("");
    try {
      const registered = await api<{ uploadToken: string }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          idNumber: form.idNumber.replace(/\./g, ""),
          properties: properties
            .filter(Boolean)
            .map((code) => ({ code, ownershipShare: 1 })),
        }),
      });
      for (const [type, file] of [
        ["ID_FRONT", idPhoto],
        ["SELFIE", selfie],
      ] as const) {
        const signed = await api<{ objectKey: string; uploadUrl: string }>(
          "/uploads/presign",
          {
            method: "POST",
            headers: { Authorization: `Bearer ${registered.uploadToken}` },
            body: JSON.stringify({
              kind: type,
              mimeType: file.type,
              sizeBytes: file.size,
            }),
          },
        );
        const upload = await fetch(signed.uploadUrl, {
          method: "PUT",
          headers: {
            "Content-Type": file.type,
            "x-amz-server-side-encryption": "AES256",
          },
          body: file,
        });
        if (!upload.ok)
          throw new Error("No fue posible cargar una de las imÃ¡genes.");
        await api("/kyc/documents", {
          method: "POST",
          headers: { Authorization: `Bearer ${registered.uploadToken}` },
          body: JSON.stringify({
            type,
            objectKey: signed.objectKey,
            mimeType: file.type,
            sizeBytes: file.size,
          }),
        });
      }
      setDone(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  if (done)
    return (
      <div className="auth-card success-state">
        <div className="success-icon">
          <Check />
        </div>
        <span className="eyebrow">SOLICITUD RECIBIDA</span>
        <h2>Ahora verificaremos tus datos</h2>
        <p className="muted">
          Te notificaremos por correo cuando el administrador revise tu
          documentaciÃ³n.
        </p>
        <button className="btn primary full" onClick={onBack}>
          Volver al inicio
        </button>
      </div>
    );
  return (
    <div className="auth-card register-card">
      <button className="back-link" onClick={onBack}>
        <ChevronLeft size={17} /> Volver
      </button>
      <span className="eyebrow">NUEVO PROPIETARIO Â· PASO {step} DE 2</span>
      <h2>{step === 1 ? "Crea tu cuenta" : "Verifica tu identidad"}</h2>
      <div className="step-line">
        <i className="active" />
        <i className={step === 2 ? "active" : ""} />
      </div>
      {step === 1 ? (
        <div className="stack">
          <div className="form-row">
            <label>
              Nombre
              <input placeholder="Tu nombre" {...field("firstName")} required />
            </label>
            <label>
              Apellido
              <input
                placeholder="Tu apellido"
                {...field("lastName")}
                required
              />
            </label>
          </div>
          <label>
            CÃ©dula de identidad
            <input placeholder="V-12.345.678" {...field("idNumber")} required />
          </label>
          <label>
            Correo electrÃ³nico
            <input
              type="email"
              placeholder="tu@correo.com"
              {...field("email")}
              required
            />
          </label>
          {properties.map((p, i) => (
            <label key={i}>
              NÃºmero de inmueble {i + 1}
              <input
                value={p}
                placeholder="Ej. A-1204"
                onChange={(e) =>
                  setProperties(
                    properties.map((x, j) => (j === i ? e.target.value : x)),
                  )
                }
              />
            </label>
          ))}
          <button
            className="add-property"
            onClick={() => setProperties([...properties, ""])}
          >
            <Plus size={16} /> Agregar otro inmueble
          </button>
          <label>
            ContraseÃ±a
            <input
              type="password"
              placeholder="MÃ­nimo 12 caracteres"
              {...field("password")}
              required
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button
            className="btn primary full"
            onClick={() =>
              form.firstName &&
              form.lastName &&
              form.email &&
              form.password.length >= 12 &&
              properties.some(Boolean)
                ? setStep(2)
                : setError(
                    "Completa los datos y usa una contraseÃ±a de al menos 12 caracteres.",
                  )
            }
          >
            Continuar <ChevronRight size={18} />
          </button>
        </div>
      ) : (
        <div className="stack">
          <p className="muted">
            Carga imÃ¡genes legibles. Se almacenan de forma privada y solo podrÃ¡n
            verlas administradores autorizados.
          </p>
          <UploadBox
            label="Foto de tu cÃ©dula"
            hint="JPG, PNG o WEBP Â· MÃ¡x. 8 MB"
            file={idPhoto}
            onFile={setIdPhoto}
          />
          <UploadBox
            label="Selfie de verificaciÃ³n"
            hint="Mira de frente y usa buena iluminaciÃ³n"
            file={selfie}
            onFile={setSelfie}
          />
          <label className="check-label">
            <input type="checkbox" required /> Confirmo que los datos
            suministrados son correctos.
          </label>
          {error && <p className="form-error">{error}</p>}
          <button
            className="btn primary full"
            onClick={submit}
            disabled={loading}
          >
            {loading ? "Enviando solicitudâ€¦" : "Enviar solicitud"}{" "}
            <ShieldCheck size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

function UploadBox({
  label,
  hint,
  file,
  onFile,
}: {
  label: string;
  hint: string;
  file?: File | null;
  onFile?: (file: File | null) => void;
}) {
  return (
    <label className="upload-box">
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => onFile?.(e.target.files?.[0] ?? null)}
      />
      <span className="upload-icon">
        {file ? <Check size={20} /> : <Upload size={20} />}
      </span>
      <b>{file?.name ?? label}</b>
      <small>
        {file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : hint}
      </small>
    </label>
  );
}

function Shell({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const owner = user.role === "OWNER";
  const nav = owner
    ? [
        { to: "/", icon: Home, label: "Inicio" },
        { to: "/historial", icon: History, label: "Historial" },
      ]
    : [
        { to: "/admin", icon: BarChart3, label: "Resumen" },
        {
          to: "/admin/solicitudes",
          icon: UserCheck,
          label: "Solicitudes",
          badge: "3",
        },
        { to: "/admin/cartas", icon: FileCheck2, label: "Cartas consulta" },
        { to: "/admin/propietarios", icon: Users, label: "Propietarios" },
      ];
  return (
    <div className="app-shell">
      <aside className={open ? "sidebar open" : "sidebar"}>
        <div className="brand">
          <Logo />
          <span>
            HELIOS <b>COMMUNITY</b>
          </span>
        </div>
        <nav>
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end>
              <n.icon size={19} />
              <span>{n.label}</span>
              {n.badge && <em>{n.badge}</em>}
            </NavLink>
          ))}
        </nav>
        <div className="side-bottom">
          <NavLink to="/ajustes">
            <Settings size={19} />
            Ajustes
          </NavLink>
          <button onClick={onLogout}>
            <LogOut size={19} />
            Cerrar sesiÃ³n
          </button>
        </div>
      </aside>
      <button className="mobile-menu" onClick={() => setOpen(!open)}>
        {open ? <X /> : <Menu />}
      </button>
      <section className="main-area">
        <Topbar user={user} />
        <div className="page-area">
          <Routes>
            {owner ? (
              <>
                <Route path="/" element={<OwnerHome user={user} />} />
                <Route path="/cartas/:id" element={<VotePage user={user} />} />
                <Route path="/historial" element={<HistoryPage />} />
                <Route path="*" element={<Navigate to="/" />} />
              </>
            ) : (
              <>
                <Route path="/admin" element={<AdminHome />} />
                <Route path="/admin/solicitudes" element={<Requests />} />
                <Route path="/admin/cartas" element={<AdminConsultations />} />
                <Route path="/admin/cartas/nueva" element={<Builder />} />
                <Route
                  path="/admin/cartas/:id/resultados"
                  element={<Results />}
                />
                <Route path="*" element={<Navigate to="/admin" />} />
              </>
            )}
          </Routes>
        </div>
      </section>
    </div>
  );
}

function Logo() {
  return <span className="logo-placeholder">H</span>;
}
function Topbar({ user }: { user: User }) {
  return (
    <header className="topbar">
      <div />
      <div className="top-actions">
        <button className="icon-btn">
          <Bell size={19} />
          <i />
        </button>
        <div className="avatar">
          {user.firstName[0]}
          {user.lastName[0]}
        </div>
        <div className="user-meta">
          <b>
            {user.firstName} {user.lastName}
          </b>
          <span>
            {user.role === "OWNER"
              ? user.properties.map((p) => p.code).join(" Â· ")
              : "AdministraciÃ³n"}
          </span>
        </div>
      </div>
    </header>
  );
}

function OwnerHome({ user }: { user: User }) {
  return (
    <>
      <PageHead
        eyebrow="MI COMUNIDAD"
        title={`Hola, ${user.firstName}`}
        text="Estas son las decisiones abiertas en las que puedes participar."
      />
      <div className="stats-strip">
        <div>
          <Vote />
          <span>
            <b>2</b> Cartas abiertas
          </span>
        </div>
        <div>
          <Building2 />
          <span>
            <b>{user.properties.length}</b> Inmuebles registrados
          </span>
        </div>
        <div>
          <FileClock />
          <span>
            <b>1</b> ParticipaciÃ³n pendiente
          </span>
        </div>
      </div>
      <section className="section-head">
        <div>
          <h3>Cartas consulta</h3>
          <p>Participa antes de la fecha lÃ­mite</p>
        </div>
        <button className="filter-button">
          <CalendarDays size={17} /> MÃ¡s recientes
        </button>
      </section>
      <div className="consultation-grid">
        {consultations.map((c) => (
          <ConsultationCard key={c.id} item={c} />
        ))}
      </div>
    </>
  );
}
function PageHead({ eyebrow, title, text, action }: any) {
  return (
    <header className="page-head">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
      {action}
    </header>
  );
}
function ConsultationCard({ item }: any) {
  return (
    <article className="consult-card">
      <div className="card-top">
        <span className={`status ${item.status.toLowerCase()}`}>
          {item.status === "Abierta" && <i />}
          {item.status}
        </span>
        <small>{item.id}</small>
      </div>
      <h3>{item.title}</h3>
      <p>{item.description}</p>
      <div className="date-grid">
        <span>
          <small>INICIO</small>
          <b>{item.starts}</b>
        </span>
        <span>
          <small>CIERRE</small>
          <b>{item.ends}</b>
        </span>
      </div>
      <div className="remaining">
        <Clock3 size={17} />
        <span>
          <small>TIEMPO RESTANTE</small>
          <b>{item.time}</b>
        </span>
      </div>
      {item.status === "Abierta" ? (
        <Link className="btn primary full" to={`/cartas/${item.id}`}>
          Participar ahora <ChevronRight size={18} />
        </Link>
      ) : (
        <button className="btn disabled full" disabled>
          Disponible prÃ³ximamente
        </button>
      )}
    </article>
  );
}

function VotePage({ user }: { user: User }) {
  const { id } = useParams();
  const item = consultations.find((x) => x.id === id) ?? consultations[0];
  const [property, setProperty] = useState(user.properties[0].id);
  const [answer, setAnswer] = useState("");
  const [services, setServices] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  if (sent)
    return (
      <div className="narrow">
        <div className="confirmation">
          <div className="success-icon">
            <Check />
          </div>
          <span className="eyebrow">VOTO REGISTRADO</span>
          <h1>Tu participaciÃ³n fue enviada</h1>
          <p>
            El inmueble{" "}
            <b>{user.properties.find((p) => p.id === property)?.code}</b> ya
            ejerciÃ³ su voto en esta ronda.
          </p>
          <Link className="btn primary" to="/">
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  return (
    <div className="narrow">
      <Link to="/" className="back-link">
        <ChevronLeft size={17} /> Volver a cartas consulta
      </Link>
      <PageHead eyebrow={item.id} title={item.title} text={item.description} />
      <div className="deadline">
        <Clock3 />
        <span>
          <small>CIERRA EL {item.ends.toUpperCase()}</small>
          <b>Quedan {item.time}</b>
        </span>
      </div>
      <section className="form-panel">
        <div className="question-block">
          <span className="question-number">ANTES DE COMENZAR</span>
          <h3>Â¿Por cuÃ¡l inmueble deseas participar?</h3>
          <p>Cada inmueble puede votar una sola vez por ronda.</p>
          <div className="property-options">
            {user.properties.map((p) => (
              <label className={property === p.id ? "selected" : ""} key={p.id}>
                <input
                  type="radio"
                  checked={property === p.id}
                  onChange={() => setProperty(p.id)}
                />
                <Building2 />
                <span>
                  <b>Inmueble {p.code}</b>
                  <small>Disponible para votar</small>
                </span>
                <Check />
              </label>
            ))}
          </div>
        </div>
        <Question
          number="01"
          title="Â¿EstÃ¡ de acuerdo con la propuesta de renovaciÃ³n del Ã¡rea de piscina?"
          required
        >
          <div className="choice-row">
            {[
              "SÃ­, estoy de acuerdo",
              "No estoy de acuerdo",
              "Necesito mÃ¡s informaciÃ³n",
            ].map((x) => (
              <label key={x} className={answer === x ? "selected" : ""}>
                <input type="radio" name="q1" onChange={() => setAnswer(x)} />
                <span>{x}</span>
              </label>
            ))}
          </div>
        </Question>
        <Question
          number="02"
          title="Â¿QuÃ© servicios considera prioritarios?"
          required
        >
          <div className="check-grid">
            {["IluminaciÃ³n", "Mobiliario", "Duchas y baÃ±os", "Paisajismo"].map(
              (x) => (
                <label
                  key={x}
                  className={services.includes(x) ? "selected" : ""}
                >
                  <input
                    type="checkbox"
                    onChange={() =>
                      setServices(
                        services.includes(x)
                          ? services.filter((v) => v !== x)
                          : [...services, x],
                      )
                    }
                  />
                  <span>{x}</span>
                  <Check />
                </label>
              ),
            )}
          </div>
        </Question>
        <Question number="03" title="Â¿Desea agregar algÃºn comentario?">
          <textarea
            placeholder="Escribe aquÃ­ tu respuesta (opcional)"
            rows={4}
          />
        </Question>
        <div className="submit-bar">
          <span>
            <ShieldCheck /> Tu voto se registrarÃ¡ de forma segura.
          </span>
          <button
            className="btn primary"
            disabled={!answer || !services.length}
            onClick={() => setSent(true)}
          >
            Enviar participaciÃ³n <ChevronRight size={18} />
          </button>
        </div>
      </section>
    </div>
  );
}
function Question({ number, title, required, children }: any) {
  return (
    <div className="question-block">
      <span className="question-number">PREGUNTA {number}</span>
      <h3>
        {title} {required && <em>*</em>}
      </h3>
      {children}
    </div>
  );
}
function HistoryPage() {
  return (
    <>
      <PageHead
        eyebrow="PARTICIPACIÃ“N"
        title="Historial de cartas"
        text="Consulta las decisiones pasadas y sus resultados publicados."
      />
      <div className="table-card">
        <div className="table-tools">
          <div className="search">
            <Search size={18} />
            <input placeholder="Buscar carta consulta" />
          </div>
          <button className="filter-button">
            <CalendarDays size={17} /> Todas las fechas
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th>Carta consulta</th>
              <th>Fecha</th>
              <th>ParticipaciÃ³n</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {consultations
              .concat([
                {
                  ...consultations[0],
                  id: "CC-2026-001",
                  title: "Normas para mudanzas",
                  status: "Cerrada",
                },
              ])
              .map((c) => (
                <tr key={c.id}>
                  <td>
                    <b>{c.title}</b>
                    <small>{c.id}</small>
                  </td>
                  <td>{c.ends}</td>
                  <td>
                    <span className="voted">
                      <Check /> Registrada
                    </span>
                  </td>
                  <td>
                    <span className={`status ${c.status.toLowerCase()}`}>
                      {c.status}
                    </span>
                  </td>
                  <td>
                    <button className="icon-btn">
                      <ChevronRight />
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function AdminHome() {
  const data = [
    { name: "SÃ­", value: 68, color: "#c7a55b" },
    { name: "No", value: 21, color: "#14385f" },
    { name: "Tal vez", value: 11, color: "#aeb8c3" },
  ];
  return (
    <>
      <PageHead
        eyebrow="ADMINISTRACIÃ“N"
        title="Resumen general"
        text="Actividad y participaciÃ³n de la comunidad al dÃ­a de hoy."
        action={
          <Link className="btn primary" to="/admin/cartas/nueva">
            <Plus size={18} /> Nueva carta consulta
          </Link>
        }
      />
      <div className="admin-stats">
        <Stat
          icon={Users}
          label="Propietarios aprobados"
          value="184"
          delta="+8 este mes"
        />
        <Stat icon={UserCheck} label="Solicitudes pendientes" value="3" warn />
        <Stat icon={FileCheck2} label="Cartas activas" value="2" />
        <Stat
          icon={Vote}
          label="ParticipaciÃ³n promedio"
          value="72%"
          delta="+6% vs. anterior"
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>ParticipaciÃ³n actual</h3>
              <p>RenovaciÃ³n del Ã¡rea de piscina</p>
            </div>
            <Link to="/admin/cartas/CC-2026-004/resultados">Ver detalle</Link>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={230}>
              <BarChart
                data={[
                  { name: "Torre A", valor: 78 },
                  { name: "Torre B", valor: 64 },
                  { name: "Torre C", valor: 71 },
                  { name: "Torre D", valor: 52 },
                ]}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar
                  dataKey="valor"
                  fill="#c7a55b"
                  radius={[6, 6, 0, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Resultado principal</h3>
              <p>128 votos registrados</p>
            </div>
          </div>
          <div className="pie-wrap">
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  innerRadius={55}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {data.map((x) => (
                    <Cell key={x.name} fill={x.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <b>
              68%<small>A favor</small>
            </b>
          </div>
          <div className="legend">
            {data.map((x) => (
              <span key={x.name}>
                <i style={{ background: x.color }} />
                {x.name}
                <b>{x.value}%</b>
              </span>
            ))}
          </div>
        </section>
      </div>
      <section className="section-head">
        <div>
          <h3>Actividad reciente</h3>
          <p>Ãšltimas acciones en la plataforma</p>
        </div>
      </section>
      <div className="activity-list">
        <Activity
          icon={UserCheck}
          text="Nueva solicitud de registro"
          detail="Carlos MÃ©ndez Â· Inmueble B-0803"
          time="Hace 12 min"
        />
        <Activity
          icon={Vote}
          text="ParticipaciÃ³n registrada"
          detail="Carta CC-2026-004 Â· Inmueble A-0302"
          time="Hace 28 min"
        />
        <Activity
          icon={FileCheck2}
          text="Carta consulta programada"
          detail="Nuevo sistema de acceso vehicular"
          time="Hace 2 h"
        />
      </div>
    </>
  );
}
function Stat({ icon: Icon, label, value, delta, warn }: any) {
  return (
    <div className="stat-card">
      <span className={warn ? "warn" : ""}>
        <Icon />
      </span>
      <div>
        <small>{label}</small>
        <b>{value}</b>
        {delta && <em>{delta}</em>}
      </div>
    </div>
  );
}
function Activity({ icon: Icon, text, detail, time }: any) {
  return (
    <div>
      <span>
        <Icon />
      </span>
      <p>
        <b>{text}</b>
        <small>{detail}</small>
      </p>
      <time>{time}</time>
    </div>
  );
}

function Requests() {
  const [selected, setSelected] = useState<any>(null);
  const rows = [
    ["MarÃ­a Elena", "RodrÃ­guez", "V-18.254.990", "A-0704", "maria@correo.com"],
    ["Carlos", "MÃ©ndez", "V-14.882.120", "B-0803", "carlos@correo.com"],
    ["SofÃ­a", "Castillo", "V-20.443.771", "C-1101", "sofia@correo.com"],
  ];
  return (
    <>
      <PageHead
        eyebrow="VERIFICACIÃ“N KYC"
        title="Solicitudes de propietarios"
        text="Revisa la identidad y los inmuebles antes de habilitar una cuenta."
      />
      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Propietario</th>
              <th>CÃ©dula</th>
              <th>Inmueble</th>
              <th>Correo</th>
              <th>Recibida</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r[4]}>
                <td>
                  <b>
                    {r[0]} {r[1]}
                  </b>
                </td>
                <td>{r[2]}</td>
                <td>
                  <span className="property-pill">{r[3]}</span>
                </td>
                <td>{r[4]}</td>
                <td>Hace {i + 1} h</td>
                <td>
                  <button
                    className="btn small secondary"
                    onClick={() => setSelected(r)}
                  >
                    Revisar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <Modal onClose={() => setSelected(null)}>
          <span className="eyebrow">VERIFICACIÃ“N DE IDENTIDAD</span>
          <h2>
            {selected[0]} {selected[1]}
          </h2>
          <div className="review-data">
            <p>
              <small>CÃ‰DULA</small>
              <b>{selected[2]}</b>
            </p>
            <p>
              <small>INMUEBLE</small>
              <b>{selected[3]}</b>
            </p>
            <p>
              <small>CORREO</small>
              <b>{selected[4]}</b>
            </p>
          </div>
          <div className="document-grid">
            <div>
              <span>Documento de identidad</span>
              <div className="doc-placeholder">
                <FileCheck2 />
                <p>
                  Vista protegida
                  <br />
                  <small>CloudFront Â· URL firmada</small>
                </p>
              </div>
            </div>
            <div>
              <span>Selfie de verificaciÃ³n</span>
              <div className="doc-placeholder person">
                <Users />
                <p>
                  Vista protegida
                  <br />
                  <small>CloudFront Â· URL firmada</small>
                </p>
              </div>
            </div>
          </div>
          <label>
            Nota de revisiÃ³n
            <textarea
              rows={3}
              placeholder="Opcional al aprobar; requerida al rechazar"
            />
          </label>
          <div className="modal-actions">
            <button className="btn danger">
              <X />
              Rechazar
            </button>
            <button className="btn primary" onClick={() => setSelected(null)}>
              <Check />
              Aprobar propietario
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
function Modal({ children, onClose }: any) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          <X />
        </button>
        {children}
      </div>
    </div>
  );
}

function AdminConsultations() {
  return (
    <>
      <PageHead
        eyebrow="GESTIÃ“N"
        title="Cartas consulta"
        text="Crea, programa y supervisa los procesos de participaciÃ³n."
        action={
          <Link className="btn primary" to="/admin/cartas/nueva">
            <Plus /> Nueva carta consulta
          </Link>
        }
      />
      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Nombre / ID</th>
              <th>Periodo</th>
              <th>Modo</th>
              <th>ParticipaciÃ³n</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {consultations.map((c) => (
              <tr key={c.id}>
                <td>
                  <b>{c.title}</b>
                  <small>{c.id}</small>
                </td>
                <td>
                  {c.starts} â€” {c.ends}
                </td>
                <td>{c.mode}</td>
                <td>
                  <div className="mini-progress">
                    <i style={{ width: `${c.progress}%` }} />
                  </div>
                  {c.progress}%
                </td>
                <td>
                  <span className={`status ${c.status.toLowerCase()}`}>
                    {c.status}
                  </span>
                </td>
                <td>
                  <Link
                    className="btn small secondary"
                    to={`/admin/cartas/${c.id}/resultados`}
                  >
                    Gestionar
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Builder() {
  const [questions, setQuestions] = useState([
    { type: "SINGLE", prompt: "", options: ["SÃ­", "No"] },
  ]);
  return (
    <>
      <PageHead
        eyebrow="NUEVA CARTA CONSULTA"
        title="Configura la participaciÃ³n"
        text="Guarda como borrador y publica cuando toda la informaciÃ³n estÃ© lista."
      />
      <div className="builder-layout">
        <div className="builder-main">
          <section className="form-panel builder-section">
            <span className="section-number">01</span>
            <h3>InformaciÃ³n general</h3>
            <div className="stack">
              <label>
                Nombre de la carta consulta
                <input placeholder="Ej. RenovaciÃ³n del Ã¡rea de piscina" />
              </label>
              <label>
                Texto introductorio
                <textarea
                  rows={5}
                  placeholder="Explica el contexto y alcance de la consulta..."
                />
              </label>
              <UploadBox
                label="Cabecera de imagen"
                hint="Formato horizontal recomendado Â· 1600 Ã— 600 px"
              />
            </div>
          </section>
          <section className="form-panel builder-section">
            <span className="section-number">02</span>
            <h3>Preguntas</h3>
            {questions.map((q, i) => (
              <div className="question-editor" key={i}>
                <div className="editor-head">
                  <b>Pregunta {i + 1}</b>
                  <select
                    value={q.type}
                    onChange={(e) =>
                      setQuestions(
                        questions.map((x, j) =>
                          j === i ? { ...x, type: e.target.value } : x,
                        ),
                      )
                    }
                  >
                    <option value="SINGLE">SelecciÃ³n simple</option>
                    <option value="MULTIPLE">SelecciÃ³n mÃºltiple</option>
                    <option value="TEXT">Texto libre</option>
                  </select>
                </div>
                <input
                  placeholder="Escribe la pregunta"
                  value={q.prompt}
                  onChange={(e) =>
                    setQuestions(
                      questions.map((x, j) =>
                        j === i ? { ...x, prompt: e.target.value } : x,
                      ),
                    )
                  }
                />
                {q.type !== "TEXT" && (
                  <div className="option-list">
                    {q.options.map((o, j) => (
                      <div key={`${i}-${j}`}>
                        <span>{String.fromCharCode(65 + j)}</span>
                        <input
                          value={o}
                          onChange={(e) =>
                            setQuestions(
                              questions.map((x, k) =>
                                k === i
                                  ? {
                                      ...x,
                                      options: x.options.map((v, l) =>
                                        l === j ? e.target.value : v,
                                      ),
                                    }
                                  : x,
                              ),
                            )
                          }
                        />
                      </div>
                    ))}
                    <button
                      className="add-property"
                      onClick={() =>
                        setQuestions(
                          questions.map((x, k) =>
                            k === i
                              ? {
                                  ...x,
                                  options: [...x.options, "Nueva opciÃ³n"],
                                }
                              : x,
                          ),
                        )
                      }
                    >
                      <Plus /> Agregar opciÃ³n
                    </button>
                  </div>
                )}
                <label className="check-label">
                  <input type="checkbox" defaultChecked /> Respuesta obligatoria
                </label>
                <button className="logic-button">
                  <CircleHelp /> AÃ±adir lÃ³gica condicional
                </button>
              </div>
            ))}
            <button
              className="btn secondary full"
              onClick={() =>
                setQuestions([
                  ...questions,
                  { type: "SINGLE", prompt: "", options: ["SÃ­", "No"] },
                ])
              }
            >
              <Plus />
              Agregar pregunta
            </button>
          </section>
        </div>
        <aside className="builder-side">
          <section className="form-panel">
            <h3>ProgramaciÃ³n</h3>
            <label>
              Fecha y hora de inicio
              <input type="datetime-local" />
            </label>
            <label>
              Fecha y hora lÃ­mite
              <input type="datetime-local" />
            </label>
            <label>
              NÃºmero de rondas
              <select>
                <option>1 ronda</option>
                <option>2 rondas</option>
                <option>3 rondas</option>
              </select>
            </label>
          </section>
          <section className="form-panel">
            <h3>Valor del voto</h3>
            <label className="radio-card">
              <input type="radio" name="mode" defaultChecked />
              <span>
                <b>Un voto por inmueble</b>
                <small>Cada inmueble representa 1 voto.</small>
              </span>
            </label>
            <label className="radio-card">
              <input type="radio" name="mode" />
              <span>
                <b>SegÃºn alÃ­cuota</b>
                <small>El peso depende de su porcentaje.</small>
              </span>
            </label>
          </section>
          <div className="builder-actions">
            <button className="btn secondary">Guardar borrador</button>
            <button className="btn primary">Programar carta</button>
          </div>
        </aside>
      </div>
    </>
  );
}

function Results() {
  const navigate = useNavigate();
  const data = [
    { name: "SÃ­", votos: 87, pct: 68, color: "#c7a55b" },
    { name: "No", votos: 27, pct: 21, color: "#14385f" },
    { name: "Tal vez", votos: 14, pct: 11, color: "#aeb8c3" },
  ];
  return (
    <>
      <button className="back-link" onClick={() => navigate(-1)}>
        <ChevronLeft />
        Volver
      </button>
      <PageHead
        eyebrow="CC-2026-004 Â· EN CURSO"
        title="RenovaciÃ³n del Ã¡rea de piscina"
        text="Resultados en tiempo real Â· Ronda 1 de 1"
        action={
          <div className="action-row">
            <button className="btn secondary">Exportar XLSX</button>
            <button className="btn primary">Concluir carta</button>
          </div>
        }
      />
      <div className="admin-stats">
        <Stat icon={Vote} label="Votos registrados" value="128" />
        <Stat icon={Building2} label="Inmuebles habilitados" value="184" />
        <Stat
          icon={BarChart3}
          label="ParticipaciÃ³n"
          value="69.6%"
          delta="Meta: 60%"
        />
        <Stat icon={Clock3} label="Tiempo restante" value="2d 8h" />
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Â¿EstÃ¡ de acuerdo con la propuesta?</h3>
              <p>DistribuciÃ³n de 128 respuestas</p>
            </div>
          </div>
          <div className="result-bars">
            {data.map((x) => (
              <div key={x.name}>
                <span>
                  <i style={{ background: x.color }} />
                  {x.name}
                  <b>
                    {x.votos} votos Â· {x.pct}%
                  </b>
                </span>
                <div>
                  <i style={{ width: `${x.pct}%`, background: x.color }} />
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Avance por torre</h3>
              <p>Porcentaje de inmuebles que participaron</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart
              layout="vertical"
              data={[
                { n: "Torre A", v: 78 },
                { n: "Torre B", v: 64 },
                { n: "Torre C", v: 71 },
                { n: "Torre D", v: 52 },
              ]}
            >
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="n"
                axisLine={false}
                tickLine={false}
              />
              <Tooltip />
              <Bar
                dataKey="v"
                fill="#173b61"
                radius={[0, 6, 6, 0]}
                barSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>
      <section className="panel participants">
        <div className="panel-head">
          <div>
            <h3>Participantes</h3>
            <p>Identidad e inmueble que ejerciÃ³ el voto</p>
          </div>
          <div className="search">
            <Search />
            <input placeholder="Buscar propietario o inmueble" />
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Propietario</th>
              <th>Inmueble</th>
              <th>Peso</th>
              <th>Fecha y hora</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Valentina Mendoza", "A-1204", "1.00", "15 Jul, 10:42"],
              ["Miguel Andrade", "B-0305", "0.82", "15 Jul, 10:31"],
              ["Teresa Rivas", "C-0901", "1.14", "15 Jul, 09:58"],
            ].map((x) => (
              <tr key={x[1]}>
                <td>
                  <b>{x[0]}</b>
                </td>
                <td>{x[1]}</td>
                <td>{x[2]}</td>
                <td>{x[3]}</td>
                <td>
                  <span className="voted">
                    <Check />
                    Validado
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
