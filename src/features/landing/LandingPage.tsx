import { Link } from 'react-router'

const FAQ = [
  {
    question: 'HEMLÉ est-il relié à une base de données distante ?',
    answer: 'Les données initiales proviennent de DummyJSON. Les modifications, médias et préférences locales sont conservés dans le navigateur.',
  },
  {
    question: 'Puis-je tester les rôles administrateur et commercial ?',
    answer: 'Oui. Deux comptes de démonstration sont affichés sur la page de connexion.',
  },
  {
    question: 'Le CRM est-il adapté aux petits écrans ?',
    answer: 'Oui. Les parcours sont conçus pour rester utilisables à 360, 768 et 1440 pixels.',
  },
]

export function LandingPage() {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <Link className="landing-brand" to="/" aria-label="HEMLÉ, accueil">
          <span>H</span>
          <strong>HEMLÉ</strong>
        </Link>
        <nav aria-label="Navigation publique">
          <a href="#fonctionnalites">Fonctionnalités</a>
          <a href="#interface">Interface</a>
          <a href="#faq">FAQ</a>
          <Link className="landing-login" to="/connexion">Se connecter</Link>
        </nav>
      </header>

      <main className="landing-main">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-orb landing-orb-one" aria-hidden="true" />
          <div className="landing-orb landing-orb-two" aria-hidden="true" />
          <div className="landing-hero-copy">
            <p className="landing-kicker">CRM commercial intégré</p>
            <h1 id="landing-title">La confiance au cœur de chaque vente.</h1>
            <p>
              HEMLÉ rassemble clients, entreprises, opportunités, devis et tâches
              dans un espace conçu pour suivre chaque relation commerciale.
            </p>
            <div className="landing-actions">
              <Link className="landing-primary" to="/connexion">Accéder à la démonstration</Link>
              <a className="landing-secondary" href="#interface">Découvrir l’interface</a>
            </div>
          </div>

          <div className="landing-preview" aria-label="Aperçu du tableau de bord HEMLÉ">
            <div className="landing-preview-bar">
              <span className="landing-logo-mini">H</span>
              <span>HEMLÉ</span>
              <div><i /><i /><i /></div>
            </div>
            <aside>
              <strong>Pilotage</strong>
              <span className="active">Tableau de bord</span>
              <span>Analyses</span>
              <strong>Commerce</strong>
              <span>Clients</span>
              <span>Opportunités</span>
            </aside>
            <div className="landing-preview-content">
              <h2>Tableau de bord</h2>
              <div className="landing-preview-kpis">
                <article><span>Clients</span><strong>30</strong></article>
                <article><span>Pipeline</span><strong>Calculé</strong></article>
                <article><span>Devis</span><strong>Calculés</strong></article>
                <article><span>Tâches</span><strong>Calculées</strong></article>
              </div>
              <div className="landing-preview-chart">
                <span style={{ height: '42%' }} />
                <span style={{ height: '68%' }} />
                <span style={{ height: '54%' }} />
                <span style={{ height: '82%' }} />
                <span style={{ height: '64%' }} />
              </div>
            </div>
          </div>
        </section>

        <section id="fonctionnalites" className="landing-section" aria-labelledby="features-title">
          <p className="landing-kicker">Une relation complète</p>
          <h2 id="features-title">Les outils essentiels, réunis</h2>
          <div className="landing-feature-grid">
            <article>
              <span aria-hidden="true">01</span>
              <h3>Clients et entreprises</h3>
              <p>Des fiches reliées aux contacts, devis, opportunités et tâches réellement enregistrés.</p>
            </article>
            <article>
              <span aria-hidden="true">02</span>
              <h3>Pipeline commercial</h3>
              <p>Suivez les étapes, les valeurs pondérées et les changements d’état depuis une vue Kanban.</p>
            </article>
            <article>
              <span aria-hidden="true">03</span>
              <h3>Devis et produits</h3>
              <p>Composez des lignes, vérifiez les remises et consultez un aperçu fidèle avant impression.</p>
            </article>
            <article>
              <span aria-hidden="true">04</span>
              <h3>Tâches et analyses</h3>
              <p>Planifiez les échéances et consultez les indicateurs recalculés à partir des données locales.</p>
            </article>
          </div>
        </section>

        <section id="interface" className="landing-section landing-interface" aria-labelledby="interface-title">
          <div>
            <p className="landing-kicker">Interface du CRM</p>
            <h2 id="interface-title">Chaque écran conserve le contexte</h2>
            <p>
              HEMLÉ affiche les filtres, la recherche et les informations associées
              dans des parcours directs et accessibles.
            </p>
          </div>
          <div className="landing-screens">
            <article>
              <header><strong>Pipeline</strong><span>5 étapes</span></header>
              <div className="landing-kanban">
                <div><b>Prospect</b><i /><i /></div>
                <div><b>Qualifié</b><i /><i /></div>
                <div><b>Proposition</b><i /></div>
                <div><b>Gagné</b><i /></div>
              </div>
            </article>
            <article>
              <header><strong>Clients</strong><span>Recherche active</span></header>
              <div className="landing-client-row"><i /><b>Client</b><span>Entreprise</span></div>
              <div className="landing-client-row"><i /><b>Client</b><span>Entreprise</span></div>
              <div className="landing-client-row"><i /><b>Client</b><span>Entreprise</span></div>
            </article>
          </div>
        </section>

        <section id="faq" className="landing-section landing-faq" aria-labelledby="faq-title">
          <p className="landing-kicker">Questions fréquentes</p>
          <h2 id="faq-title">Avant d’essayer HEMLÉ</h2>
          {FAQ.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </section>

        <section className="landing-cta" aria-labelledby="cta-title">
          <h2 id="cta-title">Découvrez l’espace HEMLÉ</h2>
          <p>Connectez-vous avec un compte de démonstration administrateur ou commercial.</p>
          <Link className="landing-primary" to="/connexion">Ouvrir la connexion</Link>
        </section>
      </main>

      <footer className="landing-footer">
        <div>
          <strong>HEMLÉ</strong>
          <p>CRM fictif développé dans le cadre académique du projet React 2026–2027.</p>
        </div>
        <div>
          <Link to="/connexion">Connexion</Link>
          <a href="#faq">FAQ</a>
        </div>
        <p>Projet d’examen — ESTM — année 2026–2027</p>
      </footer>
    </div>
  )
}
