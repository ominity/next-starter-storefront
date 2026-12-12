import { CustomerInvitationPage } from "@/components/account";
import { AuthAccountPage } from "@/components/auth";
import { routePath } from "@/lib/ominity/routes";
import { getRouting } from "@/lib/ominity/site";

import type { PageViews } from "./types";

export const accountViews = {
  account: {
    title: "Account",
    async render({ page, paths }) {
      // Ominity puts the token in place of `{token}` in the invitation email's link.
      const invitationPath = routePath("invitation", page.locale, await getRouting(), { token: "TOKEN" }).replace("TOKEN", "{token}");
      return <AuthAccountPage invitationPath={invitationPath} paths={paths} />;
    },
  },
  invitation: {
    title: "Invitation",
    render: ({ page, paths }) => <CustomerInvitationPage token={page.params.token ?? ""} paths={paths} />,
  },
} satisfies Partial<PageViews>;
