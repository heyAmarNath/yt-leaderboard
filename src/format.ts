export type FormattedCount = { compact: string; exact: string };

const compact = new Intl.NumberFormat("en", {
	notation: "compact",
	maximumSignificantDigits: 3,
});
const compactGain = new Intl.NumberFormat("en", {
	notation: "compact",
	maximumSignificantDigits: 3,
	signDisplay: "exceptZero",
});
const exact = new Intl.NumberFormat("en");
const exactGain = new Intl.NumberFormat("en", { signDisplay: "exceptZero" });
const day = new Intl.DateTimeFormat("en", {
	dateStyle: "medium",
	timeZone: "UTC",
});

export function formatCount(value: number): FormattedCount {
	return { compact: compact.format(value), exact: exact.format(value) };
}

export function formatGain(value: number): FormattedCount {
	return { compact: compactGain.format(value), exact: exactGain.format(value) };
}

export function formatDate(isoDate: string): string {
	return day.format(new Date(`${isoDate}T00:00:00Z`));
}
