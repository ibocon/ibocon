import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Blog theme and content rendering', () => {
  it('Given_PostTemplateAndStyles_When_Inspected_Then_UsesBoundedProseAndAccessibleToc', () => {
    // Given
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    const card = readFileSync(resolve(process.cwd(), 'src/components/PostCard.astro'), 'utf8');
    const post = readFileSync(resolve(process.cwd(), 'src/pages/[...slug].astro'), 'utf8');
    const header = readFileSync(resolve(process.cwd(), 'src/components/Header.astro'), 'utf8');

    // When
    const hasBoundedProse = styles.includes('--prose-measure: 46rem');

    // Then
    expect(hasBoundedProse).toBe(true);
    expect(styles).toContain('grid-template-columns: minmax(0, var(--prose-measure))');
    expect(styles).toContain(':focus-visible');
    expect(styles).toContain('white-space: pre !important');
    expect(styles).toContain('overflow-wrap: normal');
    expect(styles).toContain('word-break: normal');
    expect(styles).toContain('.prose pre.mermaid');
    expect(styles).toContain('--diagram-surface');
    expect(styles).toContain('--diagram-text');
    expect(styles).toContain('--diagram-line');
    expect(styles).toContain('.adsense-container { max-width: 100%; min-width: 0; overflow-x: clip; }');
    expect(styles).toContain('.adsense-container .adsbygoogle { display: block; max-width: 100%; min-width: 0; }');
    expect(header).toContain('id="theme-toggle"');
    expect(header).toContain('class="theme-icon"');
    expect(header).toContain('aria-pressed');
    expect(header).not.toContain('>Theme</button>');
    expect(header).toContain('site-theme-changed');
    expect(styles).toContain('.theme-toggle, .icon-button { inline-size: 36px; block-size: 36px;');
    expect(styles).toContain('.theme-icon, .icon-button-glyph { inline-size: 18px; block-size: 18px; }');
    expect(card).toContain('class="post-card"');
    expect(card).not.toContain('data-category');
    expect(post).toContain('class="container post-layout"');
    expect(post).toContain('aria-labelledby="post-title"');
    expect(post).toContain('aria-label="Table of Contents"');
  });

  it('Given_MermaidThemeChange_When_PostTemplateRuns_Then_RecreatesDiagramWithSiteTokens', () => {
    // Given
    const post = readFileSync(resolve(process.cwd(), 'src/pages/[...slug].astro'), 'utf8');
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

    // When
    const reusesDefinitions = post.includes("block.removeAttribute('data-processed')") && post.includes('block.textContent = definition');

    // Then
    expect(post).toContain('createMermaidThemeVariables');
    expect(post).toContain("document.addEventListener('site-theme-changed'");
    expect(post).toContain('darkMode');
    expect(post).toContain('mainBkg: surface');
    expect(post).toContain('textColor: text');
    expect(post).toContain('messageFontSize: 16');
    expect(post).toContain('actorMargin: 18');
    expect(post).toContain('themeCSS: `.messageText, .sequenceNumber');
    expect(styles).toContain('background: var(--diagram-surface) !important');
    expect(reusesDefinitions).toBe(true);
    expect(styles).toContain('--diagram-line');
  });

  it('Given_ListLayoutMarkup_When_Inspected_Then_RendersTagLinksWithCurrentState', () => {
    // Given
    const index = readFileSync(resolve(process.cwd(), 'src/components/PostListLayout.astro'), 'utf8');
    const post = readFileSync(resolve(process.cwd(), 'src/pages/[...slug].astro'), 'utf8');

    // When
    const hasTagFilter = index.includes('id="tag-filter"') && index.includes('aria-label="Post tags"');

    // Then
    expect(hasTagFilter).toBe(true);
    expect(index).toContain('태그로 좁히기');
    expect(index).toContain('전체 태그');
    expect(index).toContain('href={`/tags/${tag}/`}');
    expect(index).toContain("aria-current={tag === activeTag ? 'page' : undefined}");
    expect(index).not.toContain('AdSenseSlot');
    expect(index).not.toContain('blog-home-bottom');
    expect(post).toContain('<AdSenseSlot slotId={postBottomAdSlotId} />');
    expect(post).toContain("import.meta.env.PUBLIC_ADSENSE_POST_BOTTOM_SLOT_ID || 'blog-post-bottom'");
  });

  it('Given_AdSenseSlot_When_AdIsUnfilledOrBlocked_Then_SlotCollapsesWithoutHidingFilledAds', () => {
    // Given
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    const slot = readFileSync(resolve(process.cwd(), 'src/components/AdSenseSlot.astro'), 'utf8');

    // When
    const collapsesUnfilled = styles.includes('.adsense-container .adsbygoogle[data-ad-status="unfilled"] { display: none !important; }');
    const collapsesContainer = styles.includes('.adsense-container:has(> .adsbygoogle[data-ad-status="unfilled"]) { display: none; }');

    // Then
    expect(collapsesUnfilled).toBe(true);
    expect(collapsesContainer).toBe(true);
    expect(slot).toContain('new MutationObserver(sync)');
    expect(slot).toContain("attributeFilter: ['data-ad-status']");
    expect(slot).toContain("status === 'unfilled'");
    expect(slot).toContain('container.hidden = true');
    expect(slot).toContain("status === 'filled'");
    expect(slot).toContain('container.hidden = false');
    expect(slot).toContain("this.closest('.adsense-container')?.setAttribute('hidden', '')");
    expect(slot).toContain('data-ad-slot={slotId}');
  });

  it('Given_GlobalStyles_When_Inspected_Then_HiddenAttributeOverridesComponentDisplay', () => {
    // Given
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

    // When
    const hiddenRule = styles.match(/\[hidden\]\s*\{[^}]*display:\s*none\s*!important/);

    // Then
    expect(hiddenRule).not.toBeNull();
  });

  it('Given_Header_When_Inspected_Then_DefinesDeploymentRefreshContract', () => {
    // Given
    const header = readFileSync(resolve(process.cwd(), 'src/components/Header.astro'), 'utf8');

    // When
    // Then
    expect(header).toContain('data-deployment-id');
    expect(header).toContain('GITHUB_RUN_ID');
    expect(header).toContain("cache: 'no-store'");
    expect(header).toContain('document.visibilityState');
    expect(header).toContain('window.location.reload()');
  });

  it('Given_GlobalStyles_When_Inspected_Then_DefinesCascadiaCodeToken', () => {
    // Given
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');
    // When
    const usesFontsource = styles.includes('@fontsource/cascadia-code/400.css');
    // Then
    expect(usesFontsource).toBe(true);
    expect(styles).toContain('--font-code: "Cascadia Code"');
    expect(styles).toContain('font-family: var(--font-code)');
  });

  it('Given_BlogPosts_When_FencesScanned_Then_NoOpeningFenceWithoutLanguage', () => {
    // Given
    const root = resolve(process.cwd(), '..', 'blog');
    const files = readdirSync(root, { recursive: true }).map(String).filter((name) => name.endsWith('.md'));
    const bare: string[] = [];
    // When
    for (const file of files) {
      const fences = readFileSync(resolve(root, file), 'utf8').split('\n').filter((line) => line.trimEnd().startsWith('```'));
      // 마이그레이션 원본부터 닫는 펜스가 없는 글은 코드 범위를 알 수 없어 제외한다.
      if (fences.length % 2 !== 0) continue;
      if (fences.some((line, index) => index % 2 === 0 && line.trimEnd() === '```')) bare.push(file);
    }
    // Then
    expect(bare).toEqual([]);
  });

  it('Given_GlobalStyles_When_SpacingTokensInspected_Then_DefinesRemScaleAndFlowTokens', () => {
    // Given
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

    // When
    const scale = ['--space-1: 0.25rem', '--space-4: 1rem', '--space-7: 3rem', '--space-8: 4rem'];

    // Then
    for (const token of scale) {
      expect(styles).toContain(token);
    }
    expect(styles).toContain('--flow-paragraph: 1.25em');
    expect(styles).toContain('--flow-heading: var(--space-7)');
  });

  it('Given_ProseStyles_When_VerticalRhythmInspected_Then_ElementsOwnTheirMargins', () => {
    // Given
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

    // When
    const hasHeadingRule = styles.includes('.prose :where(h2) { margin-block: var(--flow-heading)');
    const hasListRule = styles.includes('.prose :where(li + li)');

    // Then
    expect(hasHeadingRule).toBe(true);
    expect(hasListRule).toBe(true);
    expect(styles).toContain('.prose :where(pre:not(.mermaid), table, figure) { margin-block: var(--flow-block); }');
    expect(styles).toContain('.prose > :first-child { margin-block-start: 0; }');
  });

  it('Given_PostHeaderStyles_When_Inspected_Then_UsesSpacingTokensInsteadOfLiteralPixels', () => {
    // Given
    const styles = readFileSync(resolve(process.cwd(), 'src/styles/global.css'), 'utf8');

    // When
    const headerRule = styles.split('\n').find((line) => line.startsWith('.post-header {')) ?? '';
    const coverRule = styles.split('\n').find((line) => line.startsWith('.post-cover {')) ?? '';

    // Then
    expect(headerRule).toContain('var(--space-7)');
    expect(coverRule).toContain('margin-top: var(--space-6)');
    expect(styles).toContain('.post-layout { display: grid;');
    expect(styles).toContain('gap: var(--space-8)');
  });
});
