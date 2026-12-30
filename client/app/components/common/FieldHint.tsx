import type { ReactNode } from "react";

type FieldHintProps = {
	// The id the field gives in `aria-describedby`; none for a hint about the whole form.
	id?: string;
	children: ReactNode;
};

const FieldHint = ({ id, children }: FieldHintProps) => (
	<p id={id} className="text-sm text-hint">
		{children}
	</p>
);

export default FieldHint;
