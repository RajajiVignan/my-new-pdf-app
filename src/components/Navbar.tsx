import { AppBar, Box, Button, Toolb          <UserMenu />ography } from '@mui/material';
import { CloudUpload, MenuBook, Person } from '@mui/icons-material';
import { useSession, signIn, signOut } from 'next-auth/react';

export default function Navbar() {
  const { data: session } = useSession();

  return (
    <AppBar position="fixed" elevation={1} sx={{ bgcolor: 'background.paper' }}>
      <Toolbar>
        <MenuBook sx={{ mr: 2, color: 'primary.main' }} />
        <Typography variant="h6" color="primary" sx={{ flexGrow: 1 }}>
          PDF Manager
        </Typography>
        
        {session ? (
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            {session.user?.role === 'ADMIN' && (
              <Button
                startIcon={<CloudUpload />}
                variant="contained"
                href="/upload"
              >
                Upload
              </Button>
            )}
            <Button
              startIcon={<Person />}
              variant="outlined"
              onClick={() => signOut()}
            >
              Sign Out
            </Button>
          </Box>
        ) : (
          <Button
            startIcon={<Person />}
            variant="contained"
            onClick={() => signIn()}
          >
            Sign In
          </Button>
        )}
      </Toolbar>
    </AppBar>
  );
}
