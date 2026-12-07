import AuthInitializer from "@/AuthInitializer";
import DocumentTitleManager from "@/components/common/DocumentTitleManager";
import NavigationGuardModal from "@/components/common/NavigationGuardModal";
import { Toaster } from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Outlet } from "react-router-dom";

const RootLayout = () => {
  const { t } = useTranslation();
  return (
    <AuthInitializer>
      <DocumentTitleManager appName={t('appName')} />
      <Outlet />
      <NavigationGuardModal />
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: 'var(--surface)',
            color: 'var(--text-main)',
            border: '1px solid var(--surface-border)',
            backdropFilter: 'blur(10px)',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            padding: '12px 24px',
            fontSize: '14px',
            fontWeight: 500,
          },
          success: {
            style: {
              borderLeft: '4px solid var(--success)',
            },
          },
          error: {
            style: {
              borderLeft: '4px solid var(--danger)',
            },
          },
        }}
        containerStyle={{ zIndex: 99999 }}
      />
    </AuthInitializer>
  );
};

export default RootLayout;