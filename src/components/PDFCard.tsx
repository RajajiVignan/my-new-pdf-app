import { Box, Grid, Paper, Typography, Button, IconButton } from '@mui/material';
import { Download, Visibility, Public, Lock } from '@mui/icons-material';
import { useSession } from 'next-auth/react';

interface FileCard {
  id: string;
  name: string;
  isPublic: boolean;
  uploadedBy: string;
}

export default function PDFCard({ id, name, isPublic, uploadedBy }: FileCard) {
  const { data: session } = useSession();

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        bgcolor: 'background.default',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {isPublic ? (
          <Public fontSize="small" color="success" />
        ) : (
          <Lock fontSize="small" color="error" />
        )}
        <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
          {name}
        </Typography>
      </Box>
      
      <Typography variant="caption" color="text.secondary">
        Uploaded by: {uploadedBy}
      </Typography>
      
      <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
        <Button
          size="small"
          startIcon={<Visibility />}
          variant="contained"
          fullWidth
          href={`/view/${id}`}
        >
          View
        </Button>
        {session?.user?.role === 'ADMIN' && (
          <IconButton
            size="small"
            color="primary"
            onClick={() => window.open(`/api/pdf/${id}`, '_blank')}
          >
            <Download fontSize="small" />
          </IconButton>
        )}
      </Box>
    </Paper>
  );
}
