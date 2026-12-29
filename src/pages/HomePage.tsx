import { useState, type CSSProperties } from 'react';
import { AustraliaMap } from '../components/AustraliaMap';
import { FacebookPreviewCard } from '../components/FacebookPreviewCard';
import { GoodDeedBubblesSection } from '../components/GoodDeedBubblesSection';
import { MediaSlideshowSection } from '../components/MediaSlideshowSection';
import {
  ArrowRightIcon,
  CalendarIcon,
  DownloadIcon,
  FileTextIcon,
  GiftIcon,
  HandHeartIcon,
  HandshakeIcon,
  HeartIcon,
  ImageIcon,
  MapPinIcon,
  MessageHeartIcon,
  ShareIcon,
  SparklesIcon,
  SproutIcon,
  SunIcon,
  UsersIcon,
  VideoIcon,
} from '../components/Icons';
import { useCampaign } from '../context/CampaignContext';
import { useRouter } from '../router';
import {
  isSafeDocumentUrl,
  isSafeHttpUrl,
  normalizeHomeMediaPairs,
  normalizeHomeSlideshowImages,
  resolveHomeMediaPairsHeading,
  resolveHomeSectionBackgrounds,
  resolveHomeSlideshowHeading,
  resolveOneMitzvahSectionBg,
} from '../services/campaignRepository';
import { isPortraitVideoUrl, isSafeImageSrc, toEmbedVideoUrl } from '../services/mediaUpload';

const CHOICE_PAIRS = [
  { darkness: 'Hatred', light: 'Love' },
  { darkness: 'Resentment', light: 'Forgiveness' },
  { darkness: 'Cruelty', light: 'Kindness' },
  { darkness: 'Division', light: 'Unity' },
  { darkness: 'Fear', light: 'Hope' },
  { darkness: 'Harm', light: 'Goodness' },
] as const;

const PARTICIPATION_ACTIONS = [
  { label: 'Say a kind word.', Icon: MessageHeartIcon },
  { label: 'Help someone.', Icon: HandHeartIcon },
  { label: 'Show compassion.', Icon: HeartIcon },
  { label: 'Give generously.', Icon: GiftIcon },
  { label: 'Forgive someone.', Icon: HandshakeIcon },
  { label: 'Serve your community.', Icon: UsersIcon },
] as const;

const SIX_PURPOSES = [
  {
    title: 'Remember',
    body: 'Honour the victims of the Bondi tragedy and stand with their families, loved ones and all those affected.',
    Icon: HeartIcon,
  },
  {
    title: 'Overcome',
    body: 'Overcome fear, hatred and division through love, forgiveness and goodness.',
    Icon: SunIcon,
  },
  {
    title: 'Unite',
    body: 'Bring together people across all faiths, cultures, ages and backgrounds.',
    Icon: UsersIcon,
  },
  {
    title: 'Act',
    body: 'Encourage every Australian to do at least one good deed.',
    Icon: HandHeartIcon,
  },
  {
    title: 'Transform',
    body: 'Bring lasting positive change to our hearts, communities, cities and nation.',
    Icon: SproutIcon,
  },
  {
    title: 'Inspire',
    body: 'Establish an enduring legacy of goodness, compassion and unity.',
    Icon: SparklesIcon,
  },
] as const;

export function HomePage() {
  const { navigate } = useRouter();
  const { store } = useCampaign();
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [previewImgFailed, setPreviewImgFailed] = useState(false);

  const publishedStatements = store.statements
    .filter((st) => st.status === 'published')
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const publishedOrganisations = store.organisations
    .filter((org) => org.status === 'published')
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const storyEmbedUrl = toEmbedVideoUrl(store.settings.storyVideoUrl);
  const isPortraitStoryVideo = isPortraitVideoUrl(store.settings.storyVideoUrl);
  const storyCaption1 = (store.settings.storyVideoCaption ?? '').trim();
  const storyEmbedUrl2 = toEmbedVideoUrl(store.settings.storyVideoUrl2 ?? '');
  const isPortraitStoryVideo2 = isPortraitVideoUrl(store.settings.storyVideoUrl2 ?? '');
  const storyCaption2 = (store.settings.storyVideoCaption2 ?? '').trim();
  const storyEmbedUrl3 = toEmbedVideoUrl(store.settings.storyVideoUrl3 ?? '');
  const isPortraitStoryVideo3 = isPortraitVideoUrl(store.settings.storyVideoUrl3 ?? '');
  const storyCaption3 = (store.settings.storyVideoCaption3 ?? '').trim();
  const storyVideos = [
    storyEmbedUrl
      ? {
          key: 'video-1',
          embedUrl: storyEmbedUrl,
          isPortrait: isPortraitStoryVideo,
          caption: storyCaption1,
          title: 'The Good Deed Day Story',
        }
      : null,
    storyEmbedUrl2
      ? {
          key: 'video-2',
          embedUrl: storyEmbedUrl2,
          isPortrait: isPortraitStoryVideo2,
          caption: storyCaption2,
          title: 'The Good Deed Day Story — Part 2',
        }
      : null,
    storyEmbedUrl3
      ? {
          key: 'video-3',
          embedUrl: storyEmbedUrl3,
          isPortrait: isPortraitStoryVideo3,
          caption: storyCaption3,
          title: 'The Good Deed Day Story — Part 3',
        }
      : null,
  ].filter((v): v is NonNullable<typeof v> => v !== null);
  const hasTwoStoryVideos = storyVideos.length >= 2;
  const isTopLandscapeWithPortraitPair =
    storyVideos.length === 3 &&
    !storyVideos[0].isPortrait &&
    storyVideos[1].isPortrait &&
    storyVideos[2].isPortrait;
  const isMixedStoryVideos =
    hasTwoStoryVideos && storyVideos.some((v) => v.isPortrait) && storyVideos.some((v) => !v.isPortrait);
  const singleStoryVideo = storyVideos.length === 1 ? storyVideos[0] : null;
  const singleStoryEmbed = singleStoryVideo?.embedUrl ?? null;
  const isSinglePortraitVideo = singleStoryVideo?.isPortrait ?? false;
  const singleStoryCaption = singleStoryVideo?.caption ?? '';
  const activeHomeMediaPairs = normalizeHomeMediaPairs(store.settings.homeMediaPairs)
    .map((item, index) => ({
      index,
      embedUrl: toEmbedVideoUrl(item.videoUrl),
      pdfUrl: isSafeDocumentUrl(item.pdfUrl) ? item.pdfUrl.trim() : '',
      pdfLabel: (item.pdfLabel ?? '').trim() || 'Open PDF Document',
    }))
    .filter((item) => Boolean(item.embedUrl || item.pdfUrl));
  const hasHomeMediaPairs = activeHomeMediaPairs.length > 0;
  const homeMediaPairsHeading = resolveHomeMediaPairsHeading(store.settings.homeMediaPairsHeading);
  const activeSlideshowImages = normalizeHomeSlideshowImages(store.settings.homeSlideshowImages);
  const hasHomeSlideshow = Boolean(store.settings.showHomeSlideshow && activeSlideshowImages.length > 0);
  const homeSlideshowHeading = resolveHomeSlideshowHeading(store.settings.homeSlideshowHeading);
  const oneMitzvahBg = resolveOneMitzvahSectionBg(hasHomeSlideshow);
  const { mediaPairsBg, storyBg, powerBg } = resolveHomeSectionBackgrounds(
    hasHomeMediaPairs,
    store.settings.showStoryVideo
  );
  const mediaPairVideoWidth =
    activeHomeMediaPairs.length >= 3 ? 185 : activeHomeMediaPairs.length === 2 ? 215 : 245;
  const mediaPairPdfWidth =
    activeHomeMediaPairs.length >= 3 ? 195 : activeHomeMediaPairs.length === 2 ? 235 : 275;
  const mediaPairHeight = Math.round((mediaPairVideoWidth * 16) / 9);
  const configuredSocialLinks = (
    [
      { label: 'Facebook', url: store.settings.socialLinks.facebook },
      { label: 'Instagram', url: store.settings.socialLinks.instagram },
      { label: 'LinkedIn', url: store.settings.socialLinks.linkedin },
      { label: 'YouTube', url: store.settings.socialLinks.youtube },
    ] as const
  ).filter((item) => isSafeHttpUrl(item.url));

  const handleShareCampaign = async () => {
    const shareText =
      'Join Good Deed Day on 14 December — a National Day of Remembrance, Goodness and Unity. Be the Light. Do Good. #GoodDeedDay #LightUpAustralia';
    const shareUrl = window.location.origin;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Good Deed Day — 14 December',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported — fall through to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      setShareFeedback('Campaign message copied to clipboard.');
      setTimeout(() => setShareFeedback(null), 3500);
    } catch {
      setShareFeedback('Share #GoodDeedDay #BeTheLight #LightUpAustralia');
      setTimeout(() => setShareFeedback(null), 3500);
    }
  };

  return (
    <div>
      {/* SECTION 01 — HERO */}
      <section className="section-ivory" style={styles.heroSection}>
        <div className="container">
          <div style={styles.heroImageFrame}>
            {!heroImgFailed ? (
              <img
                src="/images/bondi-hero-with-logo-dropshadow.jpg"
                alt="Good Deed Day logo over golden sunlight rising at Bondi Beach, Sydney"
                style={styles.heroImage}
                onError={() => setHeroImgFailed(true)}
              />
            ) : (
              <div style={styles.heroFallback} role="img" aria-label="Golden sunrise over the Australian ocean" />
            )}
          </div>

          <div style={styles.heroContent}>
            <span className="eyebrow">GOOD DEED DAY — 14 DECEMBER</span>
            <h1 style={styles.heroHeading}>Be the Light. Do Good.</h1>
            <p style={styles.heroSubheading}>A National Day of Remembrance, Goodness and Unity.</p>
            <p style={styles.heroLead}>
              Together, may we transform a day of great tragedy into a day that brings forth great light and good.
            </p>
            <p style={styles.heroQuote}>
              <em>Where good overcomes evil and light overcomes darkness.</em>
            </p>

            <div style={styles.heroActions}>
              <a
                href="/light-up-australia"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/light-up-australia');
                }}
                className="btn btn-primary btn-lg"
              >
                <SparklesIcon size={18} />
                Light Up Australia
              </a>
              <a
                href="#discover"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('discover')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="btn btn-secondary btn-lg"
              >
                Discover Good Deed Day
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02 — A NATIONAL DAY OF REMEMBRANCE, GOODNESS AND UNITY */}
      <section id="discover" className="section section-white">
        <div className="container-narrow" style={{ textAlign: 'center' }}>
          <span className="eyebrow">Remembrance · Goodness · Unity</span>
          <h2>A National Day of Remembrance, Goodness and Unity</h2>
          <div style={styles.proseBlock}>
            <p>
              On 14 December, darkness and evil sought to invade our hearts, communities, cities and nation,
              seeking to sow fear, anger, hatred and division.
            </p>
            <p>
              In remembrance of the victims of the Bondi tragedy, we propose setting apart 14 December as Good Deed
              Day — a day to reclaim our hearts so that love, goodness and light may reign.
            </p>
            <p>
              Our nation is at a crossroads. We don't have to keep walking down the road of division, hate and
              darkness. There is another road we can walk.
            </p>
            <p>
              Good Deed Day is an opportunity for people across all faiths, cultures, ages and backgrounds to stand
              together and bring forth goodness.
            </p>
            <p>
              We honour those whose lives were lost and stand with their families, loved ones, the Jewish community
              and all those affected.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem', marginTop: '2rem' }}>
            <a
              href="/documents/Good%20Deed%20Day%20%E2%80%93%20Foundational%20Vision%20and%20PurposeV4.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              Read Our National Vision and Statement
              <ArrowRightIcon size={18} />
            </a>
            <a
              href="/documents/Good%20Deed%20Day%20%E2%80%93%20The%20Story%20Behind%20the%20National%20Initiative%20%E2%80%93%20Michael%20J%20SmithV2.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              The Story Behind the National Initiative
              <FileTextIcon size={18} />
            </a>
          </div>
          <div style={styles.foundingMembersBlock}>
            <h3 style={styles.foundingMembersHeading}>Founding Members</h3>
            <div style={styles.foundingMembersGrid}>
              <div style={styles.foundingMemberCol}>
                <div style={styles.foundingLogoBox}>
                  <img
                    src="/assets/logos/christian-alliance-council-logo.png"
                    alt="Christian Alliance Council"
                    style={styles.foundingLogoImg}
                  />
                </div>
              </div>
              <div style={styles.foundingMemberCol}>
                <div style={styles.foundingLogoBox}>
                  <img
                    src="/assets/logos/rabbinical-association-of-australasia-logo.png"
                    alt="Rabbinical Association of Australasia"
                    style={styles.foundingLogoImg}
                  />
                </div>
                <a
                  href="/documents/RAA_Statement_of_Support_14_December.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                  style={{ marginTop: '1rem' }}
                >
                  <FileTextIcon size={16} />
                  Statement of Support
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CONFIGURABLE PORTRAIT VIDEO + PDF PAIRS (0..3 horizontal sets; hidden when empty) */}
      {hasHomeMediaPairs && (
        <section
          className={`section ${mediaPairsBg}`}
          data-testid="home-media-pairs-section"
          style={styles.mediaPairsSection}
        >
          <div className="container" style={activeHomeMediaPairs.length === 3 ? { maxWidth: 1340 } : undefined}>
            <div className="section-header" style={{ marginBottom: '2rem' }}>
              <h2 data-testid="home-media-pairs-heading">{homeMediaPairsHeading}</h2>
            </div>
            <div data-testid="home-media-pairs-row" style={styles.mediaPairsRow}>
              {activeHomeMediaPairs.map((pair) => (
                <div
                  key={`home-media-pair-${pair.index}`}
                  data-testid={`home-media-pair-${pair.index}`}
                  style={styles.mediaPairSet}
                >
                  {pair.embedUrl && (
                    <div
                      data-testid={`home-media-pair-video-${pair.index}`}
                      style={{
                        ...styles.mediaPairVideoFrame,
                        width: mediaPairVideoWidth,
                        height: mediaPairHeight,
                      }}
                    >
                      <iframe
                        src={pair.embedUrl}
                        title={`Featured Portrait Video ${pair.index + 1}`}
                        style={styles.videoIframe}
                        allowFullScreen
                      />
                    </div>
                  )}
                  {pair.pdfUrl && (
                    <div
                      data-testid={`home-media-pair-pdf-${pair.index}`}
                      style={{
                        ...styles.mediaPairPdfCard,
                        width: mediaPairPdfWidth,
                        height: mediaPairHeight,
                      }}
                    >
                      <iframe
                        src={
                          pair.pdfUrl.startsWith('data:')
                            ? pair.pdfUrl
                            : `${pair.pdfUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`
                        }
                        title={pair.pdfLabel}
                        style={styles.mediaPairPdfIframe}
                      />
                      <div style={styles.mediaPairPdfFooter}>
                        <a
                          href={pair.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-secondary btn-sm"
                          style={{ width: '100%', justifyContent: 'center', fontSize: '0.82rem' }}
                        >
                          <FileTextIcon size={14} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {pair.pdfLabel}
                          </span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 03 — THE GOOD DEED DAY STORY (Hidden until video is available per Spec §7 §03) */}
      {store.settings.showStoryVideo && (
        <section className={`section ${storyBg}`} data-testid="home-story-section">
          <div className={hasTwoStoryVideos ? 'container' : 'container-narrow'} style={{ textAlign: 'center' }}>
            <span className="eyebrow">Campaign Film</span>
            <h2>The Good Deed Day Story</h2>
            {isTopLandscapeWithPortraitPair ? (
              <>
                <div data-testid="story-video-top-row" style={styles.videoTopFeatured}>
                  <div style={styles.videoFrameGridItem}>
                    <iframe
                      src={storyVideos[0].embedUrl}
                      title={storyVideos[0].title}
                      style={styles.videoIframe}
                      allowFullScreen
                    />
                  </div>
                  {storyVideos[0].caption && <p style={styles.videoCaption}>{storyVideos[0].caption}</p>}
                </div>
                <div data-testid="story-video-portrait-pair" style={styles.videoPortraitPairRow}>
                  {storyVideos.slice(1).map((video) => (
                    <div
                      key={video.key}
                      style={{ ...styles.videoGridCol, ...styles.videoGridColPortrait }}
                    >
                      <div style={{ ...styles.videoFrameGridItem, ...styles.videoFramePortraitGrid }}>
                        <iframe
                          src={video.embedUrl}
                          title={video.title}
                          style={styles.videoIframe}
                          allowFullScreen
                        />
                      </div>
                      {video.caption && <p style={styles.videoCaption}>{video.caption}</p>}
                    </div>
                  ))}
                </div>
              </>
            ) : hasTwoStoryVideos ? (
              <div style={isMixedStoryVideos ? { ...styles.videoGrid, ...styles.videoGridMixed } : styles.videoGrid}>
                {storyVideos.map((video) => (
                  <div
                    key={video.key}
                    style={
                      isMixedStoryVideos
                        ? {
                            ...styles.videoGridCol,
                            ...(video.isPortrait ? styles.videoGridColPortrait : styles.videoGridColLandscape),
                          }
                        : styles.videoGridCol
                    }
                  >
                    <div
                      style={
                        video.isPortrait
                          ? { ...styles.videoFrameGridItem, ...styles.videoFramePortraitGrid }
                          : styles.videoFrameGridItem
                      }
                    >
                      <iframe
                        src={video.embedUrl}
                        title={video.title}
                        style={styles.videoIframe}
                        allowFullScreen
                      />
                    </div>
                    {video.caption && <p style={styles.videoCaption}>{video.caption}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div
                  style={
                    singleStoryEmbed && isSinglePortraitVideo
                      ? { ...styles.videoFrame, ...styles.videoFramePortrait }
                      : styles.videoFrame
                  }
                >
                  {singleStoryEmbed ? (
                    <iframe
                      src={singleStoryEmbed}
                      title="The Good Deed Day Story"
                      style={styles.videoIframe}
                      allowFullScreen
                    />
                  ) : (
                    <div style={styles.videoPlaceholder}>
                      <VideoIcon size={44} color="#F5AE13" />
                      <p style={{ color: '#FFFFFF', fontWeight: 600, margin: '0.75rem 0 0.25rem' }}>
                        Official campaign introduction video
                      </p>
                      <p style={{ color: 'rgba(255,255,255,0.72)', fontSize: '0.9rem', margin: 0 }}>
                        Video preview enabled in Admin. Add an official video URL in Admin Settings to display.
                      </p>
                    </div>
                  )}
                </div>
                {singleStoryEmbed && singleStoryCaption && <p style={styles.videoCaption}>{singleStoryCaption}</p>}
              </>
            )}
          </div>
        </section>
      )}

      {/* SECTION 04 — THE POWER OF A GOOD DEED */}
      <section className={`section ${powerBg}`} data-testid="home-power-section">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">The Power of a Good Deed</span>
            <h2>Everyone Can Do a Good Deed</h2>
          </div>

          <div className="grid-3">
            <div className="card" style={styles.centerCard}>
              <div style={styles.iconCircle}>
                <SunIcon size={26} color="#073E48" />
              </div>
              <h3>One good deed can change someone's day.</h3>
            </div>
            <div className="card" style={styles.centerCard}>
              <div style={styles.iconCircle}>
                <HandHeartIcon size={26} color="#073E48" />
              </div>
              <h3>One good deed can change someone's life.</h3>
            </div>
            <div className="card" style={styles.centerCard}>
              <div style={styles.iconCircle}>
                <UsersIcon size={26} color="#073E48" />
              </div>
              <h3>Collective good deeds can change a community, a city and a nation.</h3>
            </div>
          </div>

          <div className="container-narrow" style={{ textAlign: 'center', marginTop: '2.25rem' }}>
            <p>
              Each of us can bring about positive change in our families, schools, workplaces and communities.
            </p>
            <p>
              Goodness speaks every language, crosses cultural and religious boundaries and has the power to break
              down walls and bring people together.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 07 — LIGHT UP AUSTRALIA */}
      <section className="section section-midnight">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow eyebrow-gold">Goodness Across Australia</span>
            <h2>Let the Light Grow Across Australia</h2>
            <p className="section-lead">Every good deed makes a difference.</p>
          </div>

          <AustraliaMap compact showRecentDeeds />

          <div style={{ textAlign: 'center', marginTop: '2.25rem' }}>
            <a
              href="/light-up-australia"
              onClick={(e) => {
                e.preventDefault();
                navigate('/light-up-australia');
              }}
              className="btn btn-primary btn-lg"
            >
              Log Your Good Deed
              <ArrowRightIcon size={18} />
            </a>
          </div>
        </div>
      </section>

      {/* FLYING GOOD DEED THOUGHT BUBBLES (F-026) */}
      <GoodDeedBubblesSection />

      {/* SECTION 08 — STATEMENTS OF SUPPORT */}
      {publishedStatements.length > 0 && (
        <section className="section section-white">
          <div className="container">
            <div className="section-header">
              <span className="eyebrow">Statements of Support</span>
              <h2>Standing Together as a Nation</h2>
              <p className="section-lead">
                Faith and community leaders united in encouraging Australians to be the light and do good.
              </p>
            </div>

            <div className="grid-3">
              {publishedStatements.map((st) => (
                <article key={st.id} className="card">
                  {st.photoUrl && isSafeImageSrc(st.photoUrl) && (
                    <img
                      src={st.photoUrl}
                      alt={st.fullName}
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        marginBottom: '0.75rem',
                      }}
                    />
                  )}
                  <h3>{st.fullName}</h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--slate-teal)' }}>
                    {st.position} · {st.organisation}
                  </p>
                  <p>{st.statement}</p>
                </article>
              ))}
            </div>

            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <a
                href="/contact?category=General+enquiry"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/contact?category=General+enquiry');
                }}
                className="btn btn-secondary"
              >
                Become a Support Leader
              </a>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 05 — THE POWER OF CHOICE */}
      <section className="choice" aria-labelledby="choice-title">
        <div className="choice__inner">
          <p className="choice__eyebrow">The Power of Choice</p>
          <h2 className="choice__title" id="choice-title">
            We Have a Choice
          </h2>
          <p className="choice__lede">
            Our nation is at a crossroads. We do not have to perpetuate the darkness. We can choose to perpetuate the
            light.
          </p>

          <div className="choice__heads" aria-hidden="true">
            <span className="choice__head choice__head--dark">Darkness</span>
            <span />
            <span className="choice__head choice__head--light">Light</span>
          </div>

          <ul className="choice__list">
            {CHOICE_PAIRS.map((pair) => (
              <li key={pair.darkness} className="choice__row">
                <div className="choice__card choice__card--dark">{pair.darkness}</div>
                <span className="choice__arrow" aria-hidden="true">
                  <svg viewBox="0 0 24 24">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
                <div className="choice__card choice__card--light">{pair.light}</div>
              </li>
            ))}
          </ul>

          <div className="choice__body">
            <p>
              From a spiritual perspective, we recognise the battle between good and evil, light and darkness. While
              evil seeks to cause us to hate and hurt one another, God calls us to love and forgive one another.
            </p>
            <p>
              We can determine what we allow to grow in our hearts — <strong>darkness or light</strong> — and what we
              bring forth into our lives and cities.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 06 — HOW YOU CAN PARTICIPATE */}
      <section className="section section-ivory">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">How You Can Participate</span>
            <h2>Be Part of the Good</h2>
            <p className="section-lead">
              On 14 December, we invite every Australian to do at least one good deed.
            </p>
          </div>

          <div className="grid-3">
            {PARTICIPATION_ACTIONS.map(({ label, Icon }) => (
              <div key={label} className="card" style={styles.actionCard}>
                <div style={styles.iconCircleSmall}>
                  <Icon size={22} color="#073E48" />
                </div>
                <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{label}</h3>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: '2rem' }}>
            <p style={{ fontWeight: 600, color: 'var(--deep-teal)', marginBottom: '0.35rem' }}>
              Everyone can participate.
            </p>
            <p style={{ marginBottom: '1.5rem' }}>
              Participation is free and does not require registration.
            </p>
            <div style={styles.heroActions}>
              <a
                href="/light-up-australia"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/light-up-australia');
                }}
                className="btn btn-primary"
              >
                Log Your Good Deed
              </a>
              <button type="button" onClick={handleShareCampaign} className="btn btn-secondary">
                <ShareIcon size={18} />
                Share Good Deed Day
              </button>
            </div>
            {shareFeedback && (
              <p role="status" style={{ marginTop: '0.75rem', fontSize: '0.9rem', color: 'var(--deep-teal)' }}>
                {shareFeedback}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 09 — SUPPORTING ORGANISATIONS */}
      {publishedOrganisations.length > 0 && (
        <section className="section section-ivory">
          <div className="container">
            <div className="section-header">
              <span className="eyebrow">Partners and Supporting Organisations</span>
              <h2>United for the Good of Our Nation</h2>
            </div>

            <div className="grid-4">
              {publishedOrganisations.map((org) => (
                <div
                  key={org.id}
                  className="card"
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', textAlign: 'center' }}
                >
                  {org.logoUrl && isSafeImageSrc(org.logoUrl) && (
                    <img
                      src={org.logoUrl}
                      alt={`${org.name} logo`}
                      style={{ maxHeight: 48, width: 'auto', objectFit: 'contain' }}
                    />
                  )}
                  {org.website && isSafeHttpUrl(org.website) ? (
                    <a href={org.website} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700 }}>
                      {org.name}
                    </a>
                  ) : (
                    <strong>{org.name}</strong>
                  )}
                </div>
              ))}
            </div>

            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <a
                href="/contact?category=General+enquiry"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/contact?category=General+enquiry');
                }}
                className="btn btn-secondary"
              >
                Become a Support Organisation
              </a>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 10 — NATIONAL MEDIA LAUNCH */}
      {store.settings.showHomeMediaLaunch !== false && (
        <section className="section section-white">
          <div className="container-narrow">
            <div className="card-ivory" style={styles.launchCard}>
              {store.settings.launchIsProvisional ? (
                <span className="badge badge-provisional">Provisional — Subject to Confirmation</span>
              ) : (
                <span className="badge badge-provisional">Confirmed Launch Details</span>
              )}
              <span className="eyebrow" style={{ display: 'block', marginTop: '1rem' }}>
                {store.settings.launchIsProvisional ? 'Proposed National Media Launch' : 'National Media Launch'}
              </span>
              <h2>Standing Together at Bondi</h2>
              <p style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--deep-teal)' }}>
                {store.settings.launchDateLabel} · {store.settings.launchTimeLabel}
              </p>
              <p style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
                <MapPinIcon size={18} color="#F5AE13" />
                {store.settings.launchLocationLabel}
              </p>
              <p style={{ maxWidth: 620, margin: '0.75rem auto 1.5rem' }}>
                Faith and community leaders standing together in remembrance, goodness and unity.
                {store.settings.launchIsProvisional
                  ? ' All launch arrangements remain provisional until confirmed by the organisers.'
                  : ''}
              </p>
              <div style={styles.heroActions}>
                <a
                  href="/media"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/media');
                  }}
                  className="btn btn-secondary"
                >
                  <CalendarIcon size={18} />
                  Launch & Media Information
                </a>
                <a
                  href="/contact?category=Media+enquiry"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/contact?category=Media+enquiry');
                  }}
                  className="btn btn-primary"
                >
                  Media Enquiries
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SECTION 11 — NATIONAL VISION AND STATEMENT */}
      <section className="section section-ivory">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">National Vision and Statement</span>
            <h2>Our Vision for the Nation</h2>
          </div>

          <div className="grid-3">
            {SIX_PURPOSES.map(({ title, body, Icon }) => (
              <div key={title} className="card">
                <div style={styles.iconCircleSmall}>
                  <Icon size={22} color="#073E48" />
                </div>
                <h3 style={{ marginTop: '0.85rem' }}>{title}</h3>
                <p style={{ marginBottom: 0, fontSize: '0.975rem' }}>{body}</p>
              </div>
            ))}
          </div>

          <div style={{ ...styles.heroActions, marginTop: '2.25rem' }}>
            <a
              href="/vision"
              onClick={(e) => {
                e.preventDefault();
                navigate('/vision');
              }}
              className="btn btn-primary"
            >
              Read the National Statement
            </a>
            <button
              type="button"
              onClick={() => {
                navigate('/vision');
                setTimeout(() => window.print(), 250);
              }}
              className="btn btn-secondary"
            >
              <DownloadIcon size={18} />
              Download PDF
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 12 — PROMOTION & RESOURCES */}
      <section className="section section-white">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">Promotion & Resources</span>
            <h2>Help Spread the Good</h2>
            <p className="section-lead">
              Make it easy for every Australian, faith community, school, workplace and organisation to promote Good
              Deed Day.
            </p>
          </div>

          <div className="grid-3">
            {[
              { title: 'Social Media Graphics', desc: 'Square graphics, banners, captions & hashtags', Icon: ImageIcon },
              { title: 'Printable Posters', desc: 'A4 & A3 posters and noticeboard sheets', Icon: FileTextIcon },
              { title: 'Good Deed Day Logos', desc: 'Full-colour, white, horizontal & square vector logos', Icon: SunIcon },
              { title: 'Campaign Information', desc: 'National Vision, stakeholder & faith community guides', Icon: FileTextIcon },
              { title: 'Promotional Videos', desc: 'Campaign video and supporter video library', Icon: VideoIcon },
              { title: 'Schools & Workplaces', desc: 'Practical participation ideas for teams and classrooms', Icon: UsersIcon },
            ].map(({ title, desc, Icon }) => (
              <div key={title} className="card-ivory" style={styles.actionCard}>
                <div style={styles.iconCircleSmall}>
                  <Icon size={22} color="#073E48" />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.08rem', marginBottom: '0.2rem' }}>{title}</h3>
                  <p style={{ fontSize: '0.92rem', margin: 0 }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: '2.25rem' }}>
            <a
              href="/resources"
              onClick={(e) => {
                e.preventDefault();
                navigate('/resources');
              }}
              className="btn btn-primary"
            >
              Explore Campaign Resources
              <ArrowRightIcon size={18} />
            </a>
          </div>
        </div>
      </section>

      {/* SECTION 13 — SOCIAL MEDIA (Hidden until official accounts are configured per Spec §7 §13) */}
      {store.settings.showSocialSection && (
        <section className="section section-ivory">
          <div className="container-narrow" style={{ textAlign: 'center' }}>
            <span className="eyebrow">Social Media</span>
            <h2>Goodness in Action</h2>
            <p>
              Official campaign news, photography, and community stories across Facebook, Instagram, LinkedIn, and
              YouTube.
            </p>
            {configuredSocialLinks.length > 0 && (
              <div style={{ ...styles.heroActions, marginTop: '1.25rem' }}>
                {configuredSocialLinks.map((item) => (
                  <a
                    key={item.label}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* SECTION 14 — OUR MESSAGE TO THE NATION */}
      <section className="section section-sunlight">
        <div className="container-narrow" style={{ textAlign: 'center' }}>
          <span className="eyebrow">Our Message to the Nation</span>
          <h2>May 14 December Be a Fresh Start for Our Nation</h2>

          <div style={styles.finalMessage}>
            <p>We do not have to perpetuate the darkness. We can perpetuate the light.</p>
            <p>May we do a good deed. May we say a kind word.</p>
            <p>May we forgive one another.</p>
            <p>May we let go of hatred and let love grow.</p>
            <p>
              May we bring forth goodness and let its light shine ever brighter in our hearts, communities, cities
              and nation.
            </p>
            <p>May 14 December be a fresh start for our nation.</p>
            <p style={{ fontWeight: 700, color: 'var(--deep-teal)', fontSize: '1.2rem', marginTop: '1.25rem' }}>
              For good overcomes evil, and light overcomes darkness.
            </p>
            <p style={{ fontWeight: 700, color: 'var(--deep-teal)', fontSize: '1.3rem' }}>
              Be the Light. Do Good.
            </p>
            <p>May God bless you, and may God bless our nation.</p>
          </div>

          <div style={{ marginTop: '2rem' }}>
            <a
              href="/light-up-australia"
              onClick={(e) => {
                e.preventDefault();
                navigate('/light-up-australia');
              }}
              className="btn btn-primary btn-lg"
            >
              <SparklesIcon size={18} />
              Light Up Australia
            </a>
          </div>
        </div>
      </section>

      {/* FACEBOOK COMMUNITY PREVIEW */}
      <section className="section section-white" data-testid="home-facebook-section" style={{ paddingTop: '4rem', paddingBottom: '4rem' }}>
        <div className="container">
          <div className="section-header" style={{ marginBottom: '2rem' }}>
            <span className="eyebrow">Community · Facebook</span>
            <h2>Follow Good Deed Day on Facebook</h2>
            <p className="section-lead">
              Stay up to date with community stories, national updates, and shared acts of kindness on the official
              Good Deed Day Facebook page.
            </p>
          </div>
          <div style={{ maxWidth: 860, margin: '0 auto' }}>
            <FacebookPreviewCard />
          </div>
        </div>
      </section>

      {/* GOOGLE DRIVE IMAGE SLIDESHOW (Hidden until enabled & synced) */}
      {hasHomeSlideshow && (
        <MediaSlideshowSection
          heading={homeSlideshowHeading}
          images={activeSlideshowImages}
          intervalMs={store.settings.homeSlideshowIntervalMs}
          preventDownload={store.settings.homeSlideshowPreventDownload !== false}
        />
      )}

      {/* FEATURED INITIATIVE PREVIEW — ONE MITZVAH */}
      <section
        className={`section ${oneMitzvahBg}`}
        data-testid="home-onemitzvah-section"
        style={{ paddingTop: '4rem', paddingBottom: '4rem' }}
      >
        <div className="container">
          <div className="section-header" style={{ marginBottom: '2rem' }}>
            <span className="eyebrow">Global Movement · onemitzvah.org</span>
            <h2>If You Feel Something, Do Something</h2>
            <p className="section-lead">
              Alongside Good Deed Day in Australia, OneMitzvah.org empowers people around the world to start a chain
              reaction of good — honouring loved ones and bringing light and healing through one intentional act.
            </p>
          </div>

          <div style={styles.oneMitzvahGrid}>
            <div>
              <a
                href="https://onemitzvah.org/more"
                target="_blank"
                rel="noopener noreferrer"
                className="preview-card-link"
                aria-label="Visit One Mitzvah (onemitzvah.org/more) — opens in a new tab"
              >
                {/* Browser Window Chrome */}
                <div style={styles.previewChrome}>
                  <div style={styles.previewDots} aria-hidden="true">
                    <span style={styles.previewDot} />
                    <span style={styles.previewDot} />
                    <span style={styles.previewDot} />
                  </div>
                  <span style={styles.previewUrlPill}>https://onemitzvah.org/more</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--slate-teal)', fontWeight: 600 }} aria-hidden="true">
                    Open live site ↗
                  </span>
                </div>

                {/* Live Site Desktop Screenshot */}
                {!previewImgFailed ? (
                  <img
                    src="/images/onemitzvah-live-preview.png?v=more"
                    alt="One Mitzvah campaign website live preview"
                    style={styles.previewImg}
                    onError={() => setPreviewImgFailed(true)}
                  />
                ) : (
                  <div style={styles.previewFallback}>
                    <SunIcon size={36} color="#F5AE13" />
                    <strong style={{ color: '#FFFFFF', fontSize: '1.25rem', marginTop: '0.5rem' }}>
                      One Mitzvah
                    </strong>
                  </div>
                )}

                {/* Promotional Footer Bar */}
                <div style={styles.previewFooter}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      <span className="badge badge-provisional">93,900+ People Participating</span>
                      <span className="badge badge-provisional">1.8M+ Mitzvahs Logged</span>
                    </div>
                    <span style={{ fontSize: '0.92rem', color: 'var(--slate-teal)' }}>
                      Choose a mitzvah or start your own campaign to spark a chain reaction of good.
                    </span>
                  </div>
                  <span className="btn btn-primary btn-sm" style={{ flexShrink: 0 }}>
                    Visit OneMitzvah.org
                    <ArrowRightIcon size={15} />
                  </span>
                </div>
              </a>
            </div>

            <div style={{ ...styles.videoFrameGridItem, ...styles.videoFramePortraitGrid, maxWidth: 340 }}>
              <iframe
                src="https://www.youtube-nocookie.com/embed/XOM_xOFbiQM?rel=0"
                title="Good Deed Day — One Mitzvah"
                style={styles.videoIframe}
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  heroSection: {
    paddingTop: '1.75rem',
    paddingBottom: '4rem',
  },
  heroImageFrame: {
    position: 'relative',
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    boxShadow: 'var(--shadow-lg)',
    marginBottom: '2.25rem',
    maxHeight: 600,
    backgroundColor: '#073E48',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    maxHeight: 600,
    objectFit: 'cover',
    objectPosition: 'center',
  },
  heroFallback: {
    width: '100%',
    height: 360,
    background: 'linear-gradient(135deg, #073E48 0%, #1F6F78 45%, #F5AE13 85%, #FFF0C6 100%)',
  },
  heroContent: {
    textAlign: 'center',
    maxWidth: 820,
    margin: '0 auto',
  },
  heroHeading: {
    fontSize: 'clamp(2.375rem, 5vw, 4rem)',
    fontWeight: 800,
    color: 'var(--deep-teal)',
    marginBottom: '0.6rem',
  },
  heroSubheading: {
    fontFamily: 'var(--font-heading)',
    fontSize: 'clamp(1.2rem, 2.4vw, 1.5rem)',
    fontWeight: 600,
    color: 'var(--deep-teal)',
    marginBottom: '0.75rem',
  },
  heroLead: {
    fontSize: '1.125rem',
    maxWidth: 680,
    margin: '0 auto 0.75rem',
  },
  heroQuote: {
    color: 'var(--deep-teal)',
    fontSize: '1.05rem',
    marginBottom: '1.75rem',
  },
  heroActions: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: '0.85rem',
  },
  proseBlock: {
    textAlign: 'center',
    fontSize: '1.08rem',
    lineHeight: 1.75,
  },
  videoFrame: {
    marginTop: '1.5rem',
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    backgroundColor: 'var(--deep-teal)',
    aspectRatio: '16 / 9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: 'var(--shadow-md)',
  },
  videoFramePortrait: {
    aspectRatio: '9 / 16',
    maxWidth: 380,
    margin: '1.5rem auto 0',
  },
  videoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
    gap: '1.5rem',
    alignItems: 'center',
    marginTop: '1.5rem',
  },
  videoGridMixed: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '2rem',
  },
  videoTopFeatured: {
    maxWidth: 760,
    margin: '1.5rem auto 0',
  },
  videoPortraitPairRow: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: '2rem',
    marginTop: '2rem',
  },
  videoGridCol: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  videoGridColPortrait: {
    flex: '0 1 285px',
    maxWidth: 285,
    width: '100%',
  },
  videoGridColLandscape: {
    flex: '1 1 520px',
    maxWidth: 685,
    width: '100%',
  },
  videoCaption: {
    marginTop: '0.75rem',
    marginBottom: 0,
    textAlign: 'center',
    whiteSpace: 'pre-line',
    color: 'var(--slate-teal)',
    fontSize: '0.95rem',
    lineHeight: 1.55,
    maxWidth: 560,
    width: '100%',
    marginLeft: 'auto',
    marginRight: 'auto',
  },
  videoFrameGridItem: {
    marginTop: 0,
    width: '100%',
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    backgroundColor: 'var(--deep-teal)',
    aspectRatio: '16 / 9',
    boxShadow: 'var(--shadow-card)',
  },
  videoFramePortraitGrid: {
    aspectRatio: '9 / 16',
    maxWidth: 285,
    margin: '0 auto',
  },
  oneMitzvahGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
    gap: '2rem',
    alignItems: 'center',
    maxWidth: 1120,
    margin: '0 auto',
  },
  videoIframe: {
    width: '100%',
    height: '100%',
    border: 'none',
  },
  videoPlaceholder: {
    padding: '2rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
  },
  centerCard: {
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '2rem 1.5rem',
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: '50%',
    backgroundColor: 'var(--soft-sunlight)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '1.1rem',
  },
  iconCircleSmall: {
    width: 44,
    height: 44,
    borderRadius: '50%',
    backgroundColor: 'var(--soft-sunlight)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  actionCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    padding: '1.25rem',
  },
  placeholderSlot: {
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '2rem 1.5rem',
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: '50%',
    backgroundColor: 'var(--warm-ivory)',
    border: '1px solid var(--border-subtle)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '0.85rem',
  },
  orgPlaceholder: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.65rem',
    minHeight: 84,
    borderStyle: 'dashed',
  },
  launchCard: {
    textAlign: 'center',
    padding: '2.5rem 1.75rem',
  },
  finalMessage: {
    fontSize: '1.125rem',
    lineHeight: 1.75,
  },
  previewChrome: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem',
    padding: '0.6rem 0.9rem',
    backgroundColor: 'var(--warm-ivory)',
    borderBottom: '1px solid var(--border-subtle)',
  },
  previewDots: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem',
  },
  previewDot: {
    width: 9,
    height: 9,
    borderRadius: '50%',
    backgroundColor: 'rgba(7, 62, 72, 0.22)',
    display: 'inline-block',
  },
  previewUrlPill: {
    fontSize: '0.8rem',
    fontWeight: 600,
    color: 'var(--deep-teal)',
    backgroundColor: 'var(--pure-white)',
    border: '1px solid var(--border-subtle)',
    borderRadius: 'var(--radius-pill)',
    padding: '0.18rem 0.85rem',
  },
  previewImg: {
    width: '100%',
    height: 'auto',
    display: 'block',
  },
  previewFallback: {
    width: '100%',
    aspectRatio: '16 / 9',
    backgroundColor: 'var(--deep-teal)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewFooter: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem',
    padding: '0.9rem 1.15rem',
    backgroundColor: 'var(--pure-white)',
    borderTop: '1px solid var(--border-subtle)',
  },
  foundingMembersBlock: {
    marginTop: '3rem',
    paddingTop: '2.5rem',
    borderTop: '1px solid var(--border-subtle)',
  },
  foundingMembersHeading: {
    fontSize: 'clamp(1.5rem, 3vw, 2rem)',
    fontWeight: 700,
    color: 'var(--deep-teal)',
    margin: '0 0 1.75rem',
  },
  foundingMembersGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '2.5rem',
    alignItems: 'start',
    maxWidth: 780,
    margin: '0 auto',
  },
  foundingMemberCol: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
  },
  foundingLogoBox: {
    height: 165,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  foundingLogoImg: {
    maxHeight: '100%',
    maxWidth: '100%',
    width: 'auto',
    height: 'auto',
    objectFit: 'contain',
    display: 'block',
  },
  mediaPairsSection: {
    paddingTop: '3.25rem',
    paddingBottom: '3.25rem',
  },
  mediaPairsRow: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'stretch',
    gap: '1.5rem',
  },
  mediaPairSet: {
    display: 'flex',
    flexWrap: 'nowrap',
    alignItems: 'stretch',
    justifyContent: 'center',
    gap: '0.75rem',
    maxWidth: '100%',
  },
  mediaPairVideoFrame: {
    flexShrink: 0,
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    backgroundColor: 'var(--deep-teal)',
    boxShadow: 'var(--shadow-card)',
  },
  mediaPairPdfCard: {
    flexShrink: 0,
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    backgroundColor: 'var(--pure-white)',
    border: '1px solid var(--border-subtle)',
    boxShadow: 'var(--shadow-card)',
    display: 'flex',
    flexDirection: 'column',
  },
  mediaPairPdfIframe: {
    width: '100%',
    flex: 1,
    minHeight: 0,
    border: 'none',
    backgroundColor: '#FFFFFF',
  },
  mediaPairPdfFooter: {
    padding: '0.65rem 0.75rem',
    borderTop: '1px solid var(--border-subtle)',
    display: 'flex',
    justifyContent: 'center',
    backgroundColor: 'var(--pure-white)',
  },
};
