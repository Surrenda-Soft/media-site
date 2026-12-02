import { DownloadIcon, SparklesIcon } from '../components/Icons';
import { useRouter } from '../router';

export function VisionPage() {
  const { navigate } = useRouter();

  return (
    <div>
      <section className="section-ivory" style={{ padding: '3.5rem 0' }}>
        <div className="container-narrow" style={{ textAlign: 'center' }}>
          <span className="eyebrow">14 December · Australia</span>
          <h1>National Vision and Statement</h1>
          <p className="section-lead">
            A National Day of Remembrance, Goodness and Unity.
          </p>
          <div className="no-print" style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" onClick={() => window.print()} className="btn btn-primary btn-sm">
              <DownloadIcon size={16} />
              Print / Save as PDF
            </button>
            <a
              href="/light-up-australia"
              onClick={(e) => {
                e.preventDefault();
                navigate('/light-up-australia');
              }}
              className="btn btn-secondary btn-sm"
            >
              <SparklesIcon size={16} />
              Light Up Australia
            </a>
          </div>
        </div>
      </section>

      <section className="section section-white">
        <div className="container-narrow" style={{ lineHeight: 1.8 }}>
          <h2>The Vision</h2>
          <p>
            To establish 14 December as a national day of remembrance and good deeds, transforming a day of great
            tragedy into a day that brings forth great light and good.
          </p>
          <p>
            A day when we collectively invest love, goodness and light into our hearts, communities, cities and
            nation. A day when every Australian is encouraged to be the light and do good.
          </p>

          <h2 style={{ marginTop: '2.5rem' }}>Why 14 December</h2>
          <p>
            On 14 December, darkness and evil sought to invade our hearts, communities, cities and nation, seeking to
            sow fear, anger, hatred and division.
          </p>
          <p>
            In remembrance of the victims of the Bondi tragedy, we propose setting apart 14 December as Good Deed Day
            — a day to reclaim our hearts so that love, goodness and light may reign.
          </p>
          <p>
            We honour those whose lives were lost and stand with their families, loved ones, the Jewish community and
            all those affected.
          </p>

          <h2 style={{ marginTop: '2.5rem' }}>Our Sixfold Purpose</h2>
          <ul>
            <li>
              <strong>Remember</strong> — Honour the victims of the Bondi tragedy and stand with their families, loved
              ones and all those affected.
            </li>
            <li>
              <strong>Overcome</strong> — Overcome fear, hatred and division through love, forgiveness and goodness.
            </li>
            <li>
              <strong>Unite</strong> — Bring together people across all faiths, cultures, ages and backgrounds.
            </li>
            <li>
              <strong>Act</strong> — Encourage every Australian to do at least one good deed.
            </li>
            <li>
              <strong>Transform</strong> — Bring lasting positive change to our hearts, communities, cities and
              nation.
            </li>
            <li>
              <strong>Inspire</strong> — Establish an enduring legacy of goodness, compassion and unity.
            </li>
          </ul>

          <div className="card-ivory" style={{ marginTop: '2.5rem', textAlign: 'center', padding: '2rem' }}>
            <p style={{ fontWeight: 700, color: 'var(--deep-teal)', fontSize: '1.2rem', marginBottom: '0.35rem' }}>
              For good overcomes evil, and light overcomes darkness.
            </p>
            <p style={{ fontWeight: 700, color: 'var(--deep-teal)', fontSize: '1.3rem', marginBottom: 0 }}>
              Be the Light. Do Good.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
