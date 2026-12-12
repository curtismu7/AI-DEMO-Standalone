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

def open_requests(page, actor='agent'):
 if page.locator('#request-inspector').is_hidden() or page.evaluate('window.requestActor') != actor:
  if actor is None:
   page.locator('#request-all').click()
  else:
   if page.locator('#actor-quick-popover').is_hidden():page.locator(f'[data-actor="{actor}"]').click()
   page.wait_for_selector('#actor-quick-popover:visible')
   page.locator('[data-quick-requests]').click()
 page.wait_for_selector('#request-inspector:visible')
 page.wait_for_function('(expected) => window.requestActor === expected',arg=actor)
 page.wait_for_selector('[data-request-open]')
 assert page.locator('[data-request-open]').count() > 0, 'Requests must expose returned records'

def prepare_request_card(page,n):
 if page.locator('#request-inspector').is_hidden():open_requests(page)
 if page.locator('[data-request-card]').get_attribute('data-request-card')!=str(n):page.locator(f'[data-request-open="{n}"]').click()
 page.wait_for_function('(expected) => document.querySelector("[data-request-card]")?.dataset.requestCard === expected',arg=str(n))

def check_request_cards(page,label,actor='agent'):
 open_requests(page,actor)
 cards=page.locator('[data-request-open]').count()
 for index in range(cards):
  n=int(page.locator('[data-request-open]').nth(index).get_attribute('data-request-open'))
  prepare_request_card(page,n)
  text=page.locator('#request-cards').inner_text()
  ok(page.locator(f'#request-evidence-{n}').is_visible() and page.locator(f'#request-evidence-{n} pre').count()==3,f'{label} Requests {n} has request, response and claims')
  ok('undefined' not in text,f'{label} Requests {n} has no missing fields')

def open_tools(page):
 if page.locator('#desktop-tools-menu').is_visible():page.locator('#desktop-tools-menu').click()
 else:page.locator('#mobile-menu').click()
 page.wait_for_selector('#mobile-sheet:visible')

def return_console_from_pending(page,prompt,denial,label):
 open_tools(page)
 page.locator('.mobile-lab-links [data-page="console"]').click()
 page.wait_for_function("document.querySelector('#send') && !document.querySelector('#send').disabled")
 conversation=page.locator('#conversation').inner_text()
 ok(prompt in conversation,f'{label} retains the same request after pending navigation')
 ok('The agent is working…' not in conversation,f'{label} updates the returned conversation outside Console')
 ok(page.locator('#send').is_enabled() and page.locator('#step-run').is_enabled(),f'{label} re-enables run controls')
 if denial:ok('no booking was changed' in conversation,f'{label} preserves explicit refused result')
 else:ok('PA 218' in conversation,f'{label} preserves permitted PA 218 result')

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
  tab_focus=page.locator('.details-tabrow').evaluate('(e)=>{const r=e.getBoundingClientRect(),t=document.querySelector("#details-tab-flow").getBoundingClientRect();return t.left>=r.left&&t.right<=r.right}')
  ok(tab_focus,f'{width}px keyboard-selected Flow tab scrolls fully into its tab-row viewport')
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
  page.locator('[data-details-step="4"]').click()
  refused_step=page.locator('#details-hop-4').inner_text()
  ok('No usable specialist token' in refused_step,f'{width}px refused exchange does not invent token claims')
  ok('example-specialists-delegated-token' not in refused_step and 'nested delegation is returned' not in refused_step,f'{width}px refused exchange cannot present a successful token response')
  page.locator('#details-tab-tokens').click()
  ok(page.locator('.details-tokens details').count()==2,f'{width}px refusal Tokens omits unusable specialist token')
  ok('a2a:get_itinerary_summary' not in ''.join(page.locator('.details-tokens details').all_inner_texts()),f'{width}px refusal Tokens do not claim granted itinerary scope')
  ok('no booking was changed' in page.locator('#details-conversation').inner_text(),f'{width}px denied result preserves unchanged booking')
  for view in ('sequence','reel','topology','tokens','flow'):
   page.locator(f'#details-tab-{view}').click()
   ok('San Francisco (SFO)' not in page.locator('#details-view').inner_text(),f'{width}px denial {view} has no released itinerary')
   no_overflow(page,width,f'denial {view}')
  page.screenshot(path=str(OUT/f'{width}-denial-flow.png'),full_page=True)
  ok(errors==[],f'{width}px no JavaScript page errors: {errors}')
  page.close()
 # Ordinary destination navigation preserves the same pending run through return.
 for marker,permitted in [(None,True),('NOT A HANDOFF:',False)]:
  page,errors=load(browser,1920)
  prompt=page.evaluate("scenarios[0].text" if permitted else f"scenarios.find(s=>s.text.includes('{marker}')).text")
  for destination in ['diagram','talk']:
   label=f'{marker or "Permitted"} {destination}'
   page.locator('#message').fill(prompt);page.locator('#send').click()
   open_tools(page)
   page.locator(f'.mobile-lab-links [data-page="{destination}"]').click()
   ok(page.evaluate('window.state.working') is True,f'{label} remains pending away from Console')
   page.wait_for_function('state.runStatus === "complete"')
   ok(page.evaluate(f'currentPage === "{destination}"'),f'{label} stays on its selected destination')
   return_console_from_pending(page,prompt,not permitted,label)
  ok(errors==[],f'{marker or "Permitted"} navigation has no JavaScript errors')
  page.close()
 # Both actor-filtered and all-request views expose actual response fields.
 for marker,reason in [(None,None),('NOT A HANDOFF:','MISSING_NESTED_ACT'),('SCOPE:','SCOPE_NOT_GRANTED'),('UC2.6:','UNREGISTERED_AGENT')]:
  page,errors=load(browser,1920)
  prompt=page.evaluate("scenarios[0].text" if marker is None else f"scenarios.find(s=>s.text.includes('{marker}')).text")
  page.locator('#message').fill(prompt);page.locator('#send').click()
  page.wait_for_function('state.runStatus === "complete"')
  check_request_cards(page,marker or 'Permitted')
  page.locator('#request-all').click()
  ok(page.locator('[data-request-open]').count()==6,f'{marker} All requests exposes six returned records')
  prepare_request_card(page,4)
  specialist=page.locator('#request-cards').inner_text()
  if reason in ('MISSING_NESTED_ACT','SCOPE_NOT_GRANTED'):
   ok('No usable specialist token' in specialist,f'{marker} specialist token is unusable')
   ok('Illustrative JWT claims' not in specialist,f'{marker} does not invent successful specialist claims')
   ok('example-specialists-delegated-token' not in specialist and 'nested delegation is returned' not in specialist,f'{marker} hop 4 response does not contradict its refusal')
   ok('unusable-specialist-token' in page.locator('[data-request-open="6"]').evaluate('e=>{e.click();return document.querySelector("#request-cards").innerText}'),f'{marker} refused call cannot present a usable bearer')
  else:
   ok('Token changes · illustrative' in specialist,f'{marker} retains the returned specialist token explanation')
  check_request_cards(page,f'{marker or "Permitted"} all',None)
  widths=page.evaluate('({host:document.querySelector("#request-inspector-host").clientWidth,view:document.querySelector(".request-view").clientWidth,card:document.querySelector("[data-request-card]").clientWidth,evidence:document.querySelector(".request-evidence").clientWidth})')
  ok(abs(widths['host']-widths['view'])<=1 and abs(widths['evidence']-widths['card'])<=1 and widths['card']>=widths['host']-236,f'{marker or "Permitted"} evidence uses the full available content width: {widths}')
  for n in range(1,7):
   prepare_request_card(page,n)
   response=page.locator('.request-evidence pre').nth(1).inner_text()
   ok(bool(response.strip()) and response!='undefined',f'{marker or "Permitted"} response {n} is populated')
  if reason:
   prepare_request_card(page,6)
   ok(reason in page.locator('#request-cards').inner_text(),f'{marker} explicit refusal remains')
  else:
   prepare_request_card(page,6)
   ok('tool=itinerary.get_summary' in page.locator('#request-cards').inner_text(),'Permitted Requests contains the real illustrative tool dispatch')
  page.locator('#request-inspector-close').click();page.locator('[data-actor="agent"]').click();page.locator('[data-quick-hop="2"]').click()
  ok(page.locator('[data-request-card]').get_attribute('data-request-card')=='2' and page.locator('#request-evidence-2').is_visible(),f'{marker or "Permitted"} actor hop shortcut selects its matching returned evidence')
  page.locator('#request-inspector-close').click();page.locator('[data-actor="agent"]').click();page.locator('[data-quick-requests]').click();page.locator('[data-request-open="2"]').click();page.locator('#request-all').click()
  ok(page.locator('[data-request-open]').count()==6,f'{marker or "Permitted"} All requests restores every card after filtered navigation')
  ok(errors==[],f'{marker or "Permitted"} Requests has no JavaScript errors')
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
 # A growing viewport restores a deliberate larger diagram preference without overwriting storage.
 page,errors=load(browser,1920)
 page.evaluate("localStorage.setItem('a2a-diagram-height','600')")
 page.set_viewport_size({'width':1920,'height':350});page.reload();page.wait_for_function('window.layoutServiceOk !== undefined')
 ok(page.locator('#map-scroll').bounding_box()['height']<300,'Short viewport visibly clamps the diagram')
 page.set_viewport_size({'width':1920,'height':900})
 page.wait_for_function('Math.abs(document.querySelector("#map-scroll").getBoundingClientRect().height - 600) < 2')
 ok(abs(page.locator('#map-scroll').bounding_box()['height']-600)<2,'Growing viewport restores the saved 600px diagram')
 ok(page.evaluate("localStorage.getItem('a2a-diagram-height')")=='600','Automatic scaling preserves the saved diagram preference')
 ok(errors==[],'Responsive diagram preference has no JavaScript errors')
 grip=page.locator('#diagram-resize').bounding_box();before=page.locator('#map-scroll').bounding_box()['height']
 page.mouse.move(grip['x']+grip['width']/2,grip['y']+grip['height']/2);page.mouse.down()
 page.mouse.move(grip['x']+grip['width']/2,grip['y']+grip['height']/2-30,steps=2);page.mouse.move(grip['x']+grip['width']/2,grip['y']+grip['height']/2-60,steps=2);page.mouse.up()
 ok(abs(page.locator('#map-scroll').bounding_box()['height']-(before-60))<2,'Diagram pointer dragging follows continuous movement')
 ok(page.evaluate("localStorage.getItem('a2a-diagram-height')")==str(round(before-60)),'Diagram pointer release persists the final height')
 ok(errors==[],'Diagram pointer dragging has no JavaScript errors')
 page.close()
 # Presenter Talk track opens, drags, resizes, pops out and returns without changing the Console run.
 page,errors=load(browser,1920)
 original=page.locator('#conversation').inner_text()
 open_tools(page);page.locator('#talk-track').click()
 ok(page.locator('#talk-floating').evaluate('e=>e.open'),'Lab tools opens the floating Talk presenter')
 before=page.locator('#talk-floating').bounding_box();grip=page.locator('#talk-titlebar').bounding_box()
 page.mouse.move(grip['x']+100,grip['y']+20);page.mouse.down();page.mouse.move(grip['x']+10,grip['y']+90,steps=6);page.mouse.up()
 moved=page.locator('#talk-floating').bounding_box()
 ok(abs(moved['x']-before['x']+90)<2 and abs(moved['y']-before['y']-70)<2,'Presenter drags the Talk panel by its title')
 size_before=page.locator('#talk-floating').bounding_box()
 page.locator('#talk-titlebar').focus();page.keyboard.press('Alt+ArrowLeft');page.keyboard.press('Alt+ArrowUp')
 ok(page.evaluate('talkGeometry.w')==size_before['width']-10 and page.evaluate('talkGeometry.h')==size_before['height']-10,'Talk keyboard resizing updates its retained geometry')
 ok(page.evaluate('JSON.parse(localStorage.getItem("a2a-console-talk-geometry")).w')==size_before['width']-10,'Talk keyboard panel size persists locally')
 with page.expect_popup() as info:page.locator('#popout-talk').click()
 popup=info.value;popup.wait_for_load_state('domcontentloaded')
 ok(popup.locator('.talk li').count()==6,'Separate presenter window contains all six demo beats')
 ok(popup.evaluate('document.documentElement.dataset.theme')==page.evaluate('document.documentElement.dataset.theme'),'Talk popout follows the Console theme')
 popup.close();page.wait_for_function('document.querySelector("#talk-floating").open')
 ok(page.locator('#talk-placeholder').is_hidden(),'Closing the Talk popout restores its floating panel')
 page.locator('#close-talk').click()
 ok(not page.locator('#talk-floating').evaluate('e=>e.open'),'Close dismisses the Talk panel')
 ok(page.locator('#conversation').inner_text()==original,'Presenter Talk does not alter the current run')
 ok(errors==[],'Presenter Talk drag, resize and popout have no JavaScript errors')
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
