import { Container } from "@mui/material";
import { PublicShell } from "@/components/shells";
import { LoadingState } from "@/components/ui";

export default function LoadingProducts() {
  return (
    <PublicShell>
      <main id="main-content">
        <Container maxWidth="xl" sx={{ py: { xs: 7, md: 12 } }}>
          <LoadingState />
        </Container>
      </main>
    </PublicShell>
  );
}
