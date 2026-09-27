import { describe, it, expect } from 'vitest'
import { navGroupsFor, parentPathOf, isNavItemActive, type NavItem } from '../portal-nav'

const hrefs = (products: string[]) => navGroupsFor(products).flatMap(g => g.items.map(i => i.href))

describe('navGroupsFor', () => {
  it('always has Home and Gate-Keep, even with no products', () => {
    expect(hrefs([])).toEqual(['/dashboard', '/gate-keep'])
  })

  it('adds only the items for subscribed products', () => {
    expect(hrefs(['forge', 'harvest'])).toEqual(['/dashboard', '/templates', '/submissions', '/gate-keep'])
  })

  it('gives Decode both Extract and Pending, and Sign its own item', () => {
    expect(hrefs(['decode', 'sign'])).toEqual(['/dashboard', '/upload', '/clarifications', '/sign', '/gate-keep'])
  })

  it('never returns an empty group', () => {
    expect(navGroupsFor([]).every(g => g.items.length > 0)).toBe(true)
  })

  it('a full bundle keeps the workflow order: forms, documents, signing, files', () => {
    const labels = navGroupsFor(['forge', 'channel', 'harvest', 'decode', 'sign']).map(g => g.label)
    expect(labels).toEqual([undefined, 'Forms', 'Documents', 'Signing', 'Files'])
  })
})

describe('operator entry', () => {
  const opHrefs = (isOperator?: boolean) => navGroupsFor(['forge'], 'admin', isOperator).flatMap(g => g.items.map(i => i.href))

  it('is only for platform operators', () => {
    expect(opHrefs(true)).toContain('/operator')
    expect(opHrefs(false)).not.toContain('/operator')
    expect(opHrefs(undefined)).not.toContain('/operator')
    expect(navGroupsFor(['forge']).flatMap(g => g.items.map(i => i.href))).not.toContain('/operator')
  })

  it('sits last, in its own Platform group, apart from the customer workspace', () => {
    const groups = navGroupsFor(['forge', 'sign'], 'admin', true)
    expect(groups.at(-1)).toMatchObject({ label: 'Platform', items: [{ href: '/operator', label: 'Operator console' }] })
  })

  it('stays active on the workspace pages beneath it', () => {
    const item = navGroupsFor([], 'agent', true).at(-1)!.items[0]
    expect(isNavItemActive(item, '/operator')).toBe(true)
    expect(isNavItemActive(item, '/operator/orgs/org-1')).toBe(true)
    expect(isNavItemActive(item, '/dashboard')).toBe(false)
  })
})

describe('isNavItemActive', () => {
  const item = (href: string, alsoActive?: string[]): NavItem => ({ href, label: href, icon: (() => null) as never, alsoActive })

  it('Home is active only on /dashboard', () => {
    expect(isNavItemActive(item('/dashboard'), '/dashboard')).toBe(true)
    expect(isNavItemActive(item('/dashboard'), '/forms')).toBe(false)
  })

  it('matches nested routes but not a sibling that merely shares a prefix', () => {
    expect(isNavItemActive(item('/forms'), '/forms/kyc/history')).toBe(true)
    expect(isNavItemActive(item('/sign'), '/sign/new')).toBe(true)
    expect(isNavItemActive(item('/sign'), '/signature-help')).toBe(false)
  })

  it('honours alsoActive (status pages belong to Extract)', () => {
    expect(isNavItemActive(item('/upload', ['/status']), '/status/doc-1')).toBe(true)
  })

  it('is false when the path is unknown', () => {
    expect(isNavItemActive(item('/forms'), null)).toBe(false)
  })
})

describe('parentPathOf', () => {
  const groups = navGroupsFor(['sign', 'decode', 'channel'], 'admin')
  it('has no parent for Home or an unknown path', () => {
    expect(parentPathOf('/dashboard', groups)).toBeNull()
    expect(parentPathOf(null, groups)).toBeNull()
  })
  it('a page inside a section goes to that section', () => {
    expect(parentPathOf('/sign/send', groups)).toBe('/sign')
    expect(parentPathOf('/forms/abc/history', groups)).toBe('/forms')
    expect(parentPathOf('/status/123', groups)).toBe('/upload')
  })
  it('a section itself, or a page in no section, goes Home', () => {
    expect(parentPathOf('/sign', groups)).toBe('/dashboard')
    expect(parentPathOf('/billing/upgrade', groups)).toBe('/dashboard')
  })
})

