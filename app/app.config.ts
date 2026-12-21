export default defineAppConfig({
	ui: {
		colors: {
			primary: "teal",
			neutral: "gray",
		},
		modal: {
			slots: {
				footer: "justify-end",
			},
		},
		pagination: {
			slots: {
				list: "flex-wrap justify-center",
			},
			defaultVariants: {
				size: "sm",
			},
		},
	},
});
