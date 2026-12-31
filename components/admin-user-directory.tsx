type UserProfile = {
  id: string; email: string; full_name: string; role: string;
  hrpn_number: string | null; phone: string | null; office_name: string | null; is_active: boolean;
};

export function AdminUserDirectory({ users }: { users: UserProfile[] }) {
  return <section className="modernize-card p-4 space-y-3">
    <h2 className="font-bold text-[#2A3547]">All registered users</h2>
    <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr className="border-b border-[#EAEFF4] text-[#5A6A85]"><th className="p-2">Name / Email</th><th className="p-2">Role</th><th className="p-2">HRPN</th><th className="p-2">Mobile</th><th className="p-2">Office</th></tr></thead><tbody>
      {users.map((user) => <tr key={user.id} className="border-b border-[#EAEFF4]"><td className="p-2"><strong>{user.full_name}</strong><br />{user.email}</td><td className="p-2">{user.role}</td><td className="p-2">{user.hrpn_number || '—'}</td><td className="p-2">{user.phone || '—'}</td><td className="p-2">{user.office_name || '—'}</td></tr>)}
    </tbody></table></div>
  </section>;
}
