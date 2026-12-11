import os
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT=Path(os.environ.get('A2A_DETAILS_OUTPUT', Path.home() / 'Library/Caches/a2a-show-details'))
OUT.mkdir(parents=True, exist_ok=True)
url=os.environ.get('A2A_DETAILS_URL', 'http://127.0.0.1:8766/console-a2a-best-options.html')
count=0

def ok(condition, label):
 global count
 assert condition, label
 count += 1
 print('PASS', label, flush=True)

def load(browser, width, theme='light'):
 page=browser.new_page(viewport={'width':width,'height':1000}, color_scheme=theme)
 page.set_default_timeout(10000)
 errors=[]; page.on('pageerror', lambda error: errors.append(str(error)))
 page.goto(url); page.wait_for_function('window.layoutServiceOk !== undefined')
 return page, errors

def details_menu(page, width):
 launcher=page.locator('#desktop-tools-menu') if page.locator('#desktop-tools-menu').is_visible() else page.locator('#mobile-menu')
 launcher.click()
 page.locator('#show-details').click()
 page.wait_for_selector('#run-details-page:visible')

def console_menu(page, width):
 launcher=page.locator('#desktop-tools-menu') if page.locator('#desktop-tools-menu').is_visible() else page.locator('#mobile-menu')
 launcher.click()
 page.locator('#show-details').click()
 page.wait_for_selector('#console:visible')

def no_overflow(page, width, label):
 dimensions=page.evaluate('({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth})')
 ok(dimensions['scroll']<=dimensions['client'], f'{width}px {label} has no page horizontal overflow: {dimensions}')

with sync_playwright() as pw:
 browser=pw.chromium.launch(headless=True)
 for width in (1920,1050,390,320):
  page,errors=load(browser,width)
  original=page.locator('#conversation').inner_text()
  details_menu(page,width)
  ok(page.evaluate('window.currentPage')=='details',f'{width}px Lab tools → Show details opens the details page')
  ok(page.locator('#details-page-mount').evaluate('e=>e.classList.contains("shell")') is False,f'{width}px Details mount does not inherit the white header surface')
  ok(page.locator('#lab-navigation').get_attribute('aria-expanded')=='false',f'{width}px opening Details closes Technical lab navigation')
  page.go_back();ok(page.evaluate('window.currentPage')=='console',f'{width}px Back restores Console')
  page.go_forward();ok(page.evaluate('window.currentPage')=='details',f'{width}px Forward restores Details')
  ok(page.locator('#details-conversation').inner_text()==original.removesuffix('\n\nWhy this result?'),f'{width}px same conversation is shown')
  ok(page.locator('#details-verdict-word').inner_text()=='ALLOWED',f'{width}px permitted result is visible')
  ok(page.locator('.details-tab').count()==0,'No duplicate legacy details-tab element')
  ok(page.locator('[data-details-step]').count()==6,f'{width}px six returned sequence records')
  for n in range(1,7):
   page.locator(f'[data-details-step="{n}"]').click()
   ok(page.locator(f'#details-hop-{n} pre').count()==3,f'{width}px step {n} explanation, request, response and claims')
   evidence=page.locator(f'#details-hop-{n}')
   ok(evidence.evaluate('e=>getComputedStyle(e).display')=='block',f'{width}px step {n} evidence is a readable block')
   ok(page.locator(f'#details-hop-{n} pre').first.evaluate('e=>e.clientWidth > Math.min(250, innerWidth * 0.6)'),f'{width}px step {n} evidence has usable text width')
  ok('PA 218' in page.locator('#details-conversation').inner_text(),f'{width}px PA 218 remains in the run')
  # Keyboard tabs: right, End, Home.
  page.locator('#details-tab-sequence').focus();page.keyboard.press('ArrowRight')
  ok(page.locator('#details-tab-reel').get_attribute('aria-selected')=='true',f'{width}px ArrowRight selects Movie reel')
  page.keyboard.press('End');ok(page.locator('#details-tab-flow').get_attribute('aria-selected')=='true',f'{width}px End selects Flow')
  ok(page.locator('#details-decision-title').inner_text().startswith('ALLOWED'),f'{width}px Flow explains permitted decision')
  page.keyboard.press('Home');ok(page.locator('#details-tab-sequence').get_attribute('aria-selected')=='true',f'{width}px Home selects Sequence')
  page.locator('#details-tab-topology').click()
  ok(page.locator('#details-topology-actors > g').count()==9,f'{width}px Topology has nine actors')
  ok('Agent Control' in page.locator('#details-topology-actors').text_content(),f'{width}px Topology includes gateway control label')
  page.locator('#details-tab-tokens').click()
  token=page.locator('.details-tokens details').first
  token.locator('summary').click();token.locator('[data-token-view="decoded"]').click()
  ok(not token.locator('.token-decoded').is_hidden(),f'{width}px Tokens decode selected illustrative token')
  ok('not verified' in token.locator('.token-decoded').inner_text().lower(),f'{width}px token claims remain unverified')
  token.locator('[data-token-step]').click()
  ok(page.locator('#details-tab-sequence').get_attribute('aria-selected')=='true',f'{width}px token Inspect step returns to Sequence')
  page.locator('#details-tab-reel').click();page.locator('[data-details-reel-step="0"]').click()
  page.locator('#details-reel-play').click();page.wait_for_timeout(1320)
  ok(page.locator('[data-details-reel-step="1"]').get_attribute('aria-current')=='step',f'{width}px Movie replay reveals existing second record')
  page.locator('#details-reel-play').click()
  console_menu(page,width)
  ok(page.locator('#conversation').inner_text()==original,f'{width}px Console view preserves the conversation')
  ok(page.locator('#send').is_enabled(),f'{width}px Send remains enabled')
  no_overflow(page,width,'Console')
  # Empty/unmatched input gets no invented run.
  page.locator('#message').fill('An unmatched request');page.locator('#send').click()
  details_menu(page,width)
  ok(page.locator('#details-verdict').is_hidden(),f'{width}px unmatched request has no verdict')
  ok('No returned run to inspect' in page.locator('#details-view').inner_text(),f'{width}px unmatched request shows empty evidence')
  ok('PA 218' not in page.locator('#details-view').inner_text(),f'{width}px no itinerary disclosure for unmatched run')
  ok('PA 218' not in page.locator('#details-conversation').inner_text(),f'{width}px no itinerary disclosure in unmatched conversation')
  console_menu(page,width)
  # The denial is the third Authorization preset; resolve its exact text from the page.
  denial_text=page.evaluate("scenarios.find(s => s.text.includes('SCOPE:')).text")
  page.locator('#message').fill(denial_text);page.locator('#send').click();details_menu(page,width)
  ok(page.locator('.ping-spinner').count()>0,f'{width}px details opens while working without submitting')
  page.wait_for_function("document.querySelector('#details-agent-status').textContent.includes('refused')")
  ok(page.locator('#details-verdict-word').inner_text()=='DENIED',f'{width}px scoped refusal has DENIED result')
  page.locator('[data-details-step="6"]').click()
  ok('SCOPE_NOT_GRANTED' in page.locator('#details-hop-6').inner_text(),f'{width}px scoped refusal has explicit evidence')
  ok('no booking was changed' in page.locator('#details-conversation').inner_text(),f'{width}px denied result preserves unchanged booking')
  for view in ('sequence','reel','topology','tokens','flow'):
   page.locator(f'#details-tab-{view}').click()
   ok('San Francisco (SFO)' not in page.locator('#details-view').inner_text(),f'{width}px denial {view} has no released itinerary')
   no_overflow(page,width,f'denial {view}')
  page.screenshot(path=str(OUT/f'{width}-denial-flow.png'),full_page=True)
  ok(errors==[],f'{width}px no JavaScript page errors: {errors}')
  page.close()
 # Both themes and pending-run timing/preservation.
 for theme in ('light','dark'):
  page,errors=load(browser,1920,theme)
  page.locator('#desktop-tools-menu').click();page.locator('#theme').click();page.locator(f'[data-theme-choice="{theme}"]').click()
  page.locator('#settings-popover').evaluate('e=>e.hidden=true')
  page.locator('#message').fill(page.evaluate('scenarios[0].text'));page.locator('#send').click()
  details_menu(page,1920)
  ok(page.evaluate('window.state.working') is True,f'{theme} pending run remains pending in details')
  ok(not page.locator('#send').is_enabled(),f'{theme} pending Send remains disabled')
  page.wait_for_function("document.querySelector('#details-agent-status').textContent === 'Mock · complete'")
  ok(page.locator('#details-verdict-word').inner_text()=='ALLOWED',f'{theme} details updates from the normal return')
  ok(page.evaluate('document.documentElement.dataset.theme')==theme,f'{theme} explicit theme is applied')
  ok(page.locator('#details-page-mount').evaluate('e=>getComputedStyle(e).backgroundColor')=='rgba(0, 0, 0, 0)',f'{theme} page mount reveals the themed body')
  page.evaluate('document.activeElement.blur()');page.wait_for_timeout(100)
  page.screenshot(path=str(OUT/f'1920-{theme}-sequence.png'),full_page=True)
  page.locator('#details-tab-tokens').click();page.locator('.details-tokens summary').first.click()
  page.screenshot(path=str(OUT/f'1920-{theme}-tokens.png'),full_page=True)
  no_overflow(page,1920,f'{theme} Tokens')
  console_menu(page,1920);ok(page.locator('#send').is_enabled(),f'{theme} returned Console enables Send')
  ok(errors==[],f'{theme} no JavaScript errors')
  page.close()
 # Phone screenshots for each evidence surface.
 page,errors=load(browser,390)
 details_menu(page,390)
 page.screenshot(path=str(OUT/'390-light-sequence.png'),full_page=True)
 page.locator('#details-tab-topology').click();page.screenshot(path=str(OUT/'390-light-topology.png'),full_page=True)
 page.locator('#details-tab-tokens').click();page.locator('.details-tokens summary').first.click();page.screenshot(path=str(OUT/'390-light-tokens.png'),full_page=True)
 page.locator('#details-tab-reel').click();page.locator('#details-reel-play').click();page.locator('#details-console-view').click()
 ok(page.evaluate('window.currentPage')=='console','Exiting a playing reel returns to Console')
 ok(errors==[],'phone light/dark flows no errors')
 page.close()
 browser.close()
print(f'COMPLETE: {count} checks passed')
