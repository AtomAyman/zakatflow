import { describe, it, expect } from 'vitest';
import { moduleSlotCards, withModuleNavItems, enabledModules } from './registry';
import { Settings } from 'lucide-react';

describe('companion modules (V1 default: all off)', () => {
    it('has no enabled modules without a flag', () => {
        expect(enabledModules()).toHaveLength(0);
    });

    it('shows no cards in any slot', () => {
        expect(moduleSlotCards('overview')).toEqual([]);
        expect(moduleSlotCards('finalize')).toEqual([]);
    });

    it('leaves the menu unchanged', () => {
        const items = [{ href: '/dashboard/settings', label: 'Settings', icon: Settings }];
        expect(withModuleNavItems(items)).toEqual(items);
    });
});
