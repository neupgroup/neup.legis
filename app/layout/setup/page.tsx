'use client';

import * as React from 'react';
import { Check, X } from 'lucide-react';
import { Button } from '@neup/components/ui/button';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';

type Margins = { top: number; right: number; bottom: number; left: number };
type MarginUnit = 'in' | 'mm';
type Orientation = 'portrait' | 'landscape';
const sides: Array<keyof Margins> = ['top', 'right', 'bottom', 'left'];
const presets: Record<string, Margins> = {
    Normal: { top: 96, right: 96, bottom: 96, left: 96 },
    Narrow: { top: 48, right: 48, bottom: 48, left: 48 },
    Moderate: { top: 96, right: 72, bottom: 96, left: 72 },
    Wide: { top: 96, right: 192, bottom: 96, left: 192 },
};

// Initializes margin values from the editor that opened this popup.
function readInitialMargins(): Margins {
    const query = new URLSearchParams(window.location.search);
    return Object.fromEntries(sides.map((side) => [side, Math.max(0, Number(query.get(side)) || 0)])) as Margins;
}

// Presents margin controls in a compact popup and sends changes to the editor.
export default function LayoutSetupPage() {
    const [margins, setMargins] = React.useState<Margins>({ top: 24, right: 24, bottom: 24, left: 24 });
    const [unit, setUnit] = React.useState<MarginUnit>('in');
    const [orientation, setOrientation] = React.useState<Orientation>('portrait');
    React.useEffect(() => {
        setMargins(readInitialMargins());
        const query = new URLSearchParams(window.location.search);
        if (query.get('orientation') === 'landscape') setOrientation('landscape');
    }, []);

    // Converts stored CSS pixel margins into the selected display unit.
    function toDisplayValue(pixels: number) {
        const value = unit === 'in' ? pixels / 96 : pixels * 25.4 / 96;
        return Number(value.toFixed(2));
    }

    // Converts an entered inch or millimeter value into CSS pixels for the editor.
    function toPixels(value: number) {
        return Math.round(unit === 'in' ? value * 96 : value * 96 / 25.4);
    }

    // Sends the selected margin values back to the editor window.
    function applyMargins(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (window.opener && !window.opener.closed) {
            window.opener.postMessage({ type: 'template-layout-setup', layout: margins, orientation }, window.location.origin);
            window.close();
        }
    }

    return <main className="min-h-screen bg-background p-5 text-foreground">
        <header className="mb-5 flex items-start justify-between gap-3">
            <div><h1 className="text-lg font-semibold">Page margins</h1><p className="mt-1 text-sm text-muted-foreground">Set each margin in pixels.</p></div>
            <Button htmlType="button" type="ghost" variant="tertiary" size="icon" aria-label="Close popup" onClick={() => window.close()}><X className="h-4 w-4" /></Button>
        </header>
        <form onSubmit={applyMargins} className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="margin-preset">Default margins</Label><select id="margin-preset" className="h-10 w-full rounded-md border bg-background px-3 text-sm" defaultValue="custom" onChange={(event) => { const preset = presets[event.target.value]; if (preset) setMargins(preset); }}><option value="custom">Custom</option>{Object.keys(presets).map((name) => <option key={name} value={name}>{name}</option>)}</select></div>
            <div className="space-y-1.5"><Label htmlFor="margin-unit">Units</Label><select id="margin-unit" className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={unit} onChange={(event) => setUnit(event.target.value as MarginUnit)}><option value="in">Inches</option><option value="mm">Millimeters</option></select></div>
            <div className="space-y-1.5"><Label htmlFor="page-orientation">Orientation</Label><select id="page-orientation" className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={orientation} onChange={(event) => setOrientation(event.target.value as Orientation)}><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></div>
            {sides.map((side) => <div key={side} className="space-y-1.5"><Label htmlFor={`margin-${side}`} className="capitalize">{side} margin ({unit})</Label><Input id={`margin-${side}`} type="number" min="0" max={unit === 'in' ? '10' : '254'} step="0.01" value={toDisplayValue(margins[side])} onChange={(event) => setMargins((current) => ({ ...current, [side]: toPixels(Math.max(0, Number(event.target.value))) }))} /></div>)}
            <Button htmlType="submit" type="outlined" variant="primary" className="w-full"><Check className="mr-2 h-4 w-4" />Apply margins</Button>
        </form>
    </main>;
}
