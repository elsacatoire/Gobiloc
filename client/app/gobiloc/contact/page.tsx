import ContactLink from "@/app/components/links/ContactLink";
import UseGobilocLink from "@/app/components/links/UseGobilocLink";

const ContactPage = () => {
	return (
		<div className="flex flex-col gap-8 md:max-w-2xl md:m-auto">
			<ContactLink />
			<UseGobilocLink />
		</div>
	);
};

export default ContactPage;
