import { Container, Typography, Paper, Box, Divider, Button } from '@mui/material';
import { Settings as SettingsIcon, Language, Person } from '@mui/icons-material';
import Link from 'next/link';

const settingsCategories = [
  {
    title: 'Profile Settings',
    description: 'Update your personal information and avatar',
    icon: <Person />,
    href: '/profile',
  },
  {
    title: 'Language',
    description: 'Change your preferred language',
    icon: <Language />,
    href: '/settings/language',
  },
  {
    title: 'Account Settings',
    description: 'Manage your account preferences and security',
    icon: <SettingsIcon />,
    href: '/settings/account',
  },
];

export default function SettingsPage() {
  return (
    <Container maxWidth="md">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Settings
        </Typography>
        <Typography color="text.secondary">
          Manage your account settings and preferences
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {settingsCategories.map((category, index) => (
          <Paper
            key={index}
            component={Link}
            href={category.href}
            sx={{
              p: 3,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              textDecoration: 'none',
              color: 'inherit',
              transition: 'transform 0.2s',
              '&:hover': {
                transform: 'translateX(8px)',
              },
            }}
          >
            <Box sx={{ color: 'primary.main' }}>{category.icon}</Box>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="h6" gutterBottom>
                {category.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {category.description}
              </Typography>
            </Box>
          </Paper>
        ))}
      </Box>
    </Container>
  );
}
