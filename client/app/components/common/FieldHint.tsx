import type { ReactNode } from "react";

type FieldHintProps = {
	// The id the field gives in `aria-describedby`, so that a screen reader says
	// the hint with the field. Left out for a hint about the whole form.
	id?: string;
	children: ReactNode;
};

// The line that helps to fill a field, or a form.
const FieldHint = ({ id, children }: FieldHintProps) => (
	<p id={id} className="text-sm text-muted-foreground">
		{children}
	</p>
);

export default FieldHint;
